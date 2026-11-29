import { apiRequest } from '@/services/api/client';
import type { DiscoverData, MusicArtist, MusicCollection, MusicSearchPage, MusicTrack } from '@/types/music';

type RawArtist = string | { _id?: string; id?: string; externalId?: string; name?: string };
type RawImage = string | { url?: string; link?: string; quality?: string };
type RawSong = {
  _id?: string;
  id?: string;
  externalId?: string;
  title?: string;
  name?: string;
  artists?: RawArtist[] | { primary?: RawArtist[] };
  artist?: RawArtist | RawArtist[];
  album?: string | { _id?: string; id?: string; externalId?: string; title?: string; name?: string } | null;
  duration?: number | string | null;
  image?: RawImage[] | RawImage | null;
  artworkUrl?: string;
  streamUrl?: string;
};

type RawSearchResponse = {
  success?: boolean;
  page?: number;
  limit?: number;
  start?: number;
  total?: number;
  hasMore?: boolean;
  results?: RawSong[];
  data?: {
    page?: number;
    start?: number;
    total?: number;
    hasMore?: boolean;
    results?: RawSong[];
  };
};

function normaliseArtists(song: RawSong): MusicArtist[] {
  let artistSource: RawArtist[] = [];
  if (Array.isArray(song.artists)) {
    artistSource = song.artists;
  } else if (song.artists && Array.isArray(song.artists.primary)) {
    artistSource = song.artists.primary;
  } else if (Array.isArray(song.artist)) {
    artistSource = song.artist;
  } else if (song.artist) {
    artistSource = [song.artist];
  }

  return artistSource
    .map((artist) => {
      if (typeof artist === 'string') return { name: artist };
      return { id: artist.externalId || artist.id || artist._id, name: artist.name || 'Unknown artist' };
    })
    .filter((artist) => artist.name.trim().length > 0);
}

function normaliseArtwork(song: RawSong): string | null {
  if (song.artworkUrl) return song.artworkUrl;
  const images = Array.isArray(song.image) ? song.image : song.image ? [song.image] : [];
  const image = [...images].reverse().find((item) => typeof item === 'string' || item.url || item.link);
  if (!image) return null;
  return typeof image === 'string' ? image : image.url || image.link || null;
}

function normaliseTrack(song: RawSong): MusicTrack | null {
  const externalId = song.externalId || song.id || song._id;
  const title = song.title || song.name;
  if (!externalId || !title) return null;

  const album = typeof song.album === 'string' ? song.album : song.album?.title || song.album?.name || null;
  const albumId = typeof song.album === 'object' && song.album !== null
    ? song.album.externalId || song.album.id || song.album._id || null
    : null;
  const durationValue = typeof song.duration === 'string' ? Number(song.duration) : song.duration;
  const streamUrl = song.streamUrl || null;

  return {
    id: song._id || externalId,
    externalId,
    title,
    artists: normaliseArtists(song),
    album,
    albumId,
    duration: typeof durationValue === 'number' && Number.isFinite(durationValue) ? durationValue : null,
    artworkUrl: normaliseArtwork(song),
    streamUrl,
  };
}

export async function searchSongs(query: string, page = 1, limit = 20): Promise<MusicSearchPage> {
  const response = await apiRequest<RawSearchResponse>(
    `/api/music/search?query=${encodeURIComponent(query)}&page=${page}&limit=${limit}`,
  );
  const payload = response.data || response;
  const rawResults = Array.isArray(payload.results) ? payload.results : [];
  const seen = new Set<string>();
  const results = rawResults
    .map(normaliseTrack)
    .filter((track): track is MusicTrack => {
      if (!track || seen.has(track.externalId)) return false;
      seen.add(track.externalId);
      return true;
    });

  return {
    page: payload.page ?? response.page ?? page,
    start: payload.start ?? response.start ?? 0,
    total: payload.total ?? response.total ?? results.length,
    hasMore: payload.hasMore ?? response.hasMore ?? rawResults.length === limit,
    results,
  };
}

type PlaybackResponse = {
  success?: boolean;
  data?: { playback?: { streamUrl?: string } };
};

// ---------------------------------------------------------------------------
// Discover: JioSaavn playlists (Trending, genres) and the personal Daily Mix
// ---------------------------------------------------------------------------

/** Route id for the personal Daily Mix, used instead of a JioSaavn playlist id. */
export const DAILY_MIX_ID = 'daily-mix';

type RawCollection = { externalId?: string; title?: string; songCount?: number; artworkUrl?: string | null };

function normaliseCollection(raw: RawCollection | null | undefined): MusicCollection | null {
  if (!raw?.externalId || !raw.title) return null;
  return {
    id: raw.externalId,
    title: raw.title,
    songCount: typeof raw.songCount === 'number' ? raw.songCount : 0,
    artworkUrl: raw.artworkUrl ?? null,
  };
}

function normaliseTracks(songs: RawSong[] | undefined): MusicTrack[] {
  return (songs ?? []).map(normaliseTrack).filter((track): track is MusicTrack => track !== null);
}

type RawDiscoverResponse = {
  data?: {
    trending?: RawCollection[];
    genres?: { key?: string; label?: string; playlist?: RawCollection | null }[];
  };
};

export async function getDiscover(): Promise<DiscoverData> {
  const response = await apiRequest<RawDiscoverResponse>('/api/music/discover', { auth: false });
  return {
    trending: (response.data?.trending ?? [])
      .map(normaliseCollection)
      .filter((collection): collection is MusicCollection => collection !== null),
    genres: (response.data?.genres ?? [])
      .filter((genre) => genre.key && genre.label)
      .map((genre) => ({
        key: genre.key as string,
        label: genre.label as string,
        collection: normaliseCollection(genre.playlist),
      })),
  };
}

type RawCollectionResponse = { data?: { playlist?: RawCollection; songs?: RawSong[] } };

export async function getCollection(id: string): Promise<{ collection: MusicCollection | null; tracks: MusicTrack[] }> {
  const response = await apiRequest<RawCollectionResponse>(`/api/music/playlists/${encodeURIComponent(id)}`, { auth: false });
  return {
    collection: normaliseCollection(response.data?.playlist),
    tracks: normaliseTracks(response.data?.songs),
  };
}

type RawMixResponse = { data?: { personalised?: boolean; songs?: RawSong[] } };

export async function getDailyMix(): Promise<{ personalised: boolean; tracks: MusicTrack[] }> {
  const response = await apiRequest<RawMixResponse>('/api/music/mix');
  return {
    personalised: Boolean(response.data?.personalised),
    tracks: normaliseTracks(response.data?.songs),
  };
}

export async function getPlaybackUrl(songId: string): Promise<string> {
  const response = await apiRequest<PlaybackResponse>(`/api/songs/${encodeURIComponent(songId)}/playback`);
  const streamUrl = response.data?.playback?.streamUrl;
  if (!streamUrl) throw new Error('The server did not return a playable audio URL.');
  return streamUrl;
}
