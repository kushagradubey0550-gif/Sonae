// Small client for the local jiosaavn-api (playlists, suggestions).
// Song search still lives in musicService.js.

// 127.0.0.1 instead of localhost so we always hit the IPv4 jiosaavn-api,
// even if another app is listening on port 3000 over IPv6.
const MUSIC_API_BASE_URL = process.env.MUSIC_API_BASE_URL || 'http://127.0.0.1:3000';

// JioSaavn sends names like "Lofi &amp;amp; Chill" – decode until nothing changes.
const decodeHtml = (value) => {
  let text = String(value ?? '');
  for (let i = 0; i < 3; i += 1) {
    const next = text
      .replace(/&amp;/g, '&')
      .replace(/&quot;/g, '"')
      .replace(/&#0?39;/g, "'")
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>');
    if (next === text) break;
    text = next;
  }
  return text.trim();
};

const largestImage = (images) =>
  Array.isArray(images) && images.length > 0 ? images[images.length - 1]?.url ?? null : null;

const fetchMusicApi = async (path, params = {}) => {
  const url = new URL(`/api${path}`, MUSIC_API_BASE_URL);
  Object.entries(params).forEach(([key, value]) => url.searchParams.set(key, String(value)));

  const response = await fetch(url, { signal: AbortSignal.timeout(15000) });

  if (!response.ok) {
    throw new Error(`Music API returned status ${response.status} for ${path}`);
  }

  const result = await response.json();

  if (!result.success) {
    throw new Error(`Music API returned an unsuccessful response for ${path}`);
  }

  return result.data;
};

// Same shape musicService.js produces, so songService.getOrCreateSong can save it.
const mapSong = (song) => ({
  externalId: song.id,
  title: song.name,
  artists: (song.artists?.primary ?? [])
    .map((artist) => ({ externalId: artist.id, name: artist.name }))
    .filter((artist) => artist.externalId && artist.name),
  album: song.album ? { externalId: song.album.id, title: song.album.name } : null,
  releaseDate: song.releaseDate ?? null,
  duration: song.duration ?? null,
  image: song.image ?? []
});

const mapPlaylist = (playlist) => ({
  externalId: String(playlist.id),
  title: decodeHtml(playlist.name),
  songCount: Number(playlist.songCount) || 0,
  language: playlist.language ?? null,
  artworkUrl: largestImage(playlist.image)
});

const searchPlaylists = async (query, limit = 10) => {
  const data = await fetchMusicApi('/search/playlists', { query, page: 1, limit });
  return (data.results ?? []).map(mapPlaylist).filter((playlist) => playlist.songCount > 0);
};

const getPlaylist = async (playlistId, limit = 40) => {
  const data = await fetchMusicApi('/playlists', { id: playlistId, page: 0, limit });
  return {
    playlist: mapPlaylist(data),
    songs: (data.songs ?? []).map(mapSong)
  };
};

const getSongSuggestions = async (externalId, limit = 15) => {
  const data = await fetchMusicApi(`/songs/${encodeURIComponent(externalId)}/suggestions`, { limit });
  return (Array.isArray(data) ? data : []).map(mapSong);
};

module.exports = {
  searchPlaylists,
  getPlaylist,
  getSongSuggestions
};
