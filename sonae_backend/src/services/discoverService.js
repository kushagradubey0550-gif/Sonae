const History = require('../models/history');
const getOrCreateSong = require('./songService');
const searchSongs = require('./musicService');
const { searchPlaylists, getPlaylist, getSongSuggestions } = require('./jiosaavnClient');

// ---------------------------------------------------------------------------
// Home sections. Each genre tile opens the top JioSaavn playlist for its query.
// ---------------------------------------------------------------------------
const TRENDING_QUERY = 'trending';
// `prefer` picks a specific playlist from the results when the first hit is a poor fit.
const GENRES = [
  { key: 'pop', label: 'Pop', query: 'pop songs', prefer: /best of pop/i },
  { key: 'punjabi', label: 'Punjabi', query: 'punjabi hits' },
  { key: 'romance', label: 'Romance', query: 'romantic hits' },
  { key: 'party', label: 'Party', query: 'party hits' },
  { key: 'lofi', label: 'Lofi', query: 'lofi' },
  { key: 'indie', label: 'Indie', query: 'indie' }
];

// ---------------------------------------------------------------------------
// Tiny in-memory cache so Home doesn't call JioSaavn on every open.
// Resets when the server restarts, which is fine for this data.
// ---------------------------------------------------------------------------
const cache = new Map();

const remember = async (key, ttlMs, load) => {
  const hit = cache.get(key);
  if (hit && hit.expiresAt > Date.now()) return hit.value;

  const value = await load();
  cache.set(key, { value, expiresAt: Date.now() + ttlMs });
  return value;
};

const MINUTES = 60 * 1000;

// ---------------------------------------------------------------------------
// Save songs to MongoDB (so they get an _id for playback, likes, playlists,
// history) and drop compilation duplicates – same rule as search.
// ---------------------------------------------------------------------------
const getSongFingerprint = (song) => {
  const title = String(song.title ?? '').toLowerCase().trim();
  const artists = (song.artists ?? []).map((a) => a.name.toLowerCase().trim()).sort().join('|');
  return `${title}::${artists}::${song.duration}`;
};

const SAVE_CONCURRENCY = 5;

// Two songs by the same artist saved at the same moment can both try to create
// that artist; the loser gets a duplicate-key error. Retrying once finds the
// artist the other request just created.
const saveSong = async (songData) => {
  try {
    return await getOrCreateSong(songData);
  } catch (firstError) {
    try {
      return await getOrCreateSong(songData);
    } catch (error) {
      console.error(`Error caching song ${songData.externalId}:`, error.message);
      return null;
    }
  }
};

const cacheSongs = async (songsData, limit = Infinity) => {
  // 1. Drop duplicates first (same rule as search), keeping the original order.
  const seenExternalIds = new Set();
  const seenFingerprints = new Set();
  const unique = [];

  for (const songData of songsData) {
    if (unique.length >= limit) break;
    if (!songData?.externalId) continue;

    const fingerprint = getSongFingerprint(songData);
    if (seenExternalIds.has(songData.externalId) || seenFingerprints.has(fingerprint)) continue;
    seenExternalIds.add(songData.externalId);
    seenFingerprints.add(fingerprint);
    unique.push(songData);
  }

  // 2. Save a few at a time instead of one by one, keeping the order.
  const saved = new Array(unique.length).fill(null);
  let next = 0;
  const worker = async () => {
    while (next < unique.length) {
      const index = next;
      next += 1;
      saved[index] = await saveSong(unique[index]);
    }
  };
  await Promise.all(Array.from({ length: Math.min(SAVE_CONCURRENCY, unique.length) }, worker));

  return saved.filter(Boolean);
};

// ---------------------------------------------------------------------------
// GET /api/music/discover  ->  { trending: [playlist], genres: [{ key, label, playlist }] }
// ---------------------------------------------------------------------------
const getDiscover = () =>
  remember('discover', 30 * MINUTES, async () => {
    const [trendingResult, ...genreResults] = await Promise.allSettled([
      searchPlaylists(TRENDING_QUERY, 10),
      ...GENRES.map((genre) => searchPlaylists(genre.query, 5))
    ]);

    const pickPlaylist = (genre, result) => {
      if (result.status !== 'fulfilled') return null;
      const playlists = result.value;
      return (genre.prefer && playlists.find((p) => genre.prefer.test(p.title))) || playlists[0] || null;
    };

    return {
      trending: trendingResult.status === 'fulfilled' ? trendingResult.value : [],
      genres: GENRES.map((genre, index) => ({
        key: genre.key,
        label: genre.label,
        playlist: pickPlaylist(genre, genreResults[index])
      }))
    };
  });

// ---------------------------------------------------------------------------
// GET /api/music/playlists/:playlistId  ->  { playlist, songs }
// ---------------------------------------------------------------------------
const getPlaylistDetail = (playlistId) =>
  remember(`playlist:${playlistId}`, 30 * MINUTES, async () => {
    const { playlist, songs } = await getPlaylist(playlistId, 40);
    return { playlist, songs: await cacheSongs(songs) };
  });

// ---------------------------------------------------------------------------
// GET /api/music/mix  ->  { personalised, songs }
// Built from the user's last few distinct songs + JioSaavn "similar songs".
// Same mix for the whole day (cached per user per date).
// ---------------------------------------------------------------------------
const MIX_SEEDS = 3;
const MIX_SIZE = 25;

// Take one song from each list in turn, so the mix alternates between
// sources instead of 15 songs in a row from one.
const interleave = (lists) => {
  const result = [];
  const longest = Math.max(0, ...lists.map((list) => list.length));
  for (let i = 0; i < longest; i += 1) {
    for (const list of lists) {
      if (list[i]) result.push(list[i]);
    }
  }
  return result;
};

const fulfilledValues = (results) =>
  results.filter((r) => r.status === 'fulfilled').map((r) => r.value);

const getTrendingSongs = async (limit) => {
  const [topTrending] = await searchPlaylists(TRENDING_QUERY, 1);
  if (!topTrending) return [];
  const { songs } = await getPlaylist(topTrending.externalId, limit);
  return songs;
};

// More songs by an artist, via normal song search. Works everywhere,
// unlike JioSaavn's radio-based suggestions which fail from some servers.
// Only songs actually credited to that artist – a plain search for a short
// name like "DA FUTURE" also returns unrelated songs containing those words.
const getArtistSongs = async (artistName, page) => {
  const { results } = await searchSongs(artistName, page, 20);
  const name = artistName.toLowerCase();
  return results.filter((song) =>
    song.artists.some((artist) => artist.name.toLowerCase() === name)
  );
};
const MIX_ARTISTS = 5;

const getDailyMix = (userId) => {
  const today = new Date().toISOString().slice(0, 10);

  return remember(`mix:${userId}:${today}`, 6 * 60 * MINUTES, async () => {
    const recent = await History.find({ user: userId })
      .sort({ timestamp: -1 })
      .limit(30)
      .populate({
        path: 'song',
        select: 'externalId artists',
        populate: { path: 'artists', select: 'name' }
      });

    // Distinct recent songs and distinct recent artists, newest first.
    const recentExternalIds = [];
    const recentArtists = [];
    for (const entry of recent) {
      const externalId = entry.song?.externalId;
      if (externalId && !recentExternalIds.includes(externalId)) recentExternalIds.push(externalId);
      for (const artist of entry.song?.artists ?? []) {
        if (artist?.name && !recentArtists.includes(artist.name)) recentArtists.push(artist.name);
      }
    }

    const seeds = recentExternalIds.slice(0, MIX_SEEDS);

    // New user with no history: start them off with the top trending playlist.
    if (seeds.length === 0) {
      return { personalised: false, songs: await cacheSongs(await getTrendingSongs(MIX_SIZE), MIX_SIZE) };
    }

    const recentSet = new Set(recentExternalIds);
    const isNew = (song) => !recentSet.has(song.externalId);

    // 1. JioSaavn "similar songs" for the latest songs (best match when available).
    const suggested = interleave(
      fulfilledValues(await Promise.allSettled(seeds.map((id) => getSongSuggestions(id, 15))))
    ).filter(isNew);

    let candidates = suggested;

    // 2. Not enough? Add more songs by the artists the user has been playing.
    //    The search page changes by day so the mix doesn't repeat every day.
    if (candidates.length < MIX_SIZE) {
      const page = (Math.floor(Date.now() / 86400000) % 3) + 1;
      const artistSongs = interleave(
        fulfilledValues(
          await Promise.allSettled(recentArtists.slice(0, MIX_ARTISTS).map((name) => getArtistSongs(name, page)))
        )
      ).filter(isNew);
      candidates = candidates.concat(artistSongs);
    }

    // 3. Trending songs at the end as filler. Candidates still contain duplicates
    //    (same song from two artist searches), so we can't tell yet whether we
    //    have enough – cacheSongs keeps the first MIX_SIZE unique songs, so the
    //    user's own artists always come first and trending only fills the gap.
    const trending = await getTrendingSongs(MIX_SIZE).catch(() => []);
    candidates = candidates.concat(trending.filter(isNew));

    return { personalised: true, songs: await cacheSongs(candidates, MIX_SIZE) };
  });
};

module.exports = { getDiscover, getPlaylistDetail, getDailyMix };
