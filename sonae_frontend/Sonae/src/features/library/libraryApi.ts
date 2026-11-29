import { apiRequest } from '@/services/api/client';
import type { MusicArtist, MusicTrack } from '@/types/music';

export type PlaylistSummary = {
  _id: string;
  name: string;
  songs: unknown[];
  createdAt?: string;
  updatedAt?: string;
};

export type PlaylistDetail = Omit<PlaylistSummary, 'songs'> & {
  songs: MusicTrack[];
};

export type HistoryEntry = {
  _id: string;
  song: MusicTrack;
  timestamp?: string;
};

type RecordValue = Record<string, unknown>;

function asRecord(value: unknown): RecordValue | null {
  return typeof value === 'object' && value !== null ? (value as RecordValue) : null;
}

function asString(value: unknown): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

function normaliseArtist(value: unknown): MusicArtist | null {
  if (typeof value === 'string') return { name: value };
  const artist = asRecord(value);
  if (!artist) return null;
  const name = asString(artist.name) || asString(artist.title);
  if (!name) return null;
  const id = asString(artist._id) || asString(artist.id) || asString(artist.externalId);
  return { id, name };
}

function normaliseArtwork(value: unknown): string | null {
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) {
    const candidates = [...value].reverse();
    for (const candidate of candidates) {
      const image = asRecord(candidate);
      const url = typeof candidate === 'string' ? candidate : asString(image?.url) || asString(image?.link);
      if (url) return url;
    }
  }
  const image = asRecord(value);
  return asString(image?.url) || asString(image?.link) || null;
}

export function normaliseBackendSong(value: unknown): MusicTrack | null {
  const song = asRecord(value);
  if (!song) return null;

  const id = asString(song._id) || asString(song.id) || asString(song.externalId);
  const externalId = asString(song.externalId) || asString(song.id) || id;
  const title = asString(song.title) || asString(song.name);
  if (!id || !externalId || !title) return null;

  const artistValue = song.artists ?? song.artist;
  const artistCandidates = Array.isArray(artistValue)
    ? artistValue
    : asRecord(artistValue) && Array.isArray(asRecord(artistValue)?.primary)
      ? (asRecord(artistValue)?.primary as unknown[])
      : artistValue
        ? [artistValue]
        : [];
  const artists = artistCandidates.map(normaliseArtist).filter((artist): artist is MusicArtist => artist !== null);

  const albumValue = song.album;
  const albumRecord = asRecord(albumValue);
  const album = typeof albumValue === 'string'
    ? albumValue
    : asString(albumRecord?.title) || asString(albumRecord?.name) || null;

  const rawDuration = song.duration;
  const duration = typeof rawDuration === 'number'
    ? rawDuration
    : typeof rawDuration === 'string'
      ? Number(rawDuration)
      : null;


  return {
    id,
    externalId,
    title,
    artists,
    album,
    albumId: asString(albumRecord?.externalId) || asString(albumRecord?.id) || asString(albumRecord?._id) || null,
    duration: typeof duration === 'number' && Number.isFinite(duration) ? duration : null,
    artworkUrl: asString(song.artworkUrl) || normaliseArtwork(song.image),
    streamUrl: asString(song.streamUrl) || null,
  };
}

function unwrapArray(payload: unknown): unknown[] {
  if (Array.isArray(payload)) return payload;
  const record = asRecord(payload);
  if (!record) return [];
  if (Array.isArray(record.data)) return record.data;
  if (Array.isArray(record.results)) return record.results;
  if (Array.isArray(record.playlists)) return record.playlists;
  if (Array.isArray(record.likedSongs)) return record.likedSongs;
  return [];
}

function normalisePlaylist(value: unknown): PlaylistSummary | null {
  const playlist = asRecord(value);
  if (!playlist) return null;
  const id = asString(playlist._id) || asString(playlist.id);
  const name = asString(playlist.name);
  if (!id || !name) return null;
  return {
    _id: id,
    name,
    songs: Array.isArray(playlist.songs) ? playlist.songs : [],
    createdAt: asString(playlist.createdAt),
    updatedAt: asString(playlist.updatedAt),
  };
}

export async function getLikedSongs(): Promise<MusicTrack[]> {
  const payload = await apiRequest<unknown>('/api/all-liked-songs/liked-songs');
  return unwrapArray(payload)
    .map((entry) => {
      const record = asRecord(entry);
      return normaliseBackendSong(record?.song ?? entry);
    })
    .filter((song): song is MusicTrack => song !== null);
}

export async function likeSong(songId: string): Promise<void> {
  await apiRequest(`/api/likes/${encodeURIComponent(songId)}`, { method: 'POST' });
}

export async function unlikeSong(songId: string): Promise<void> {
  await apiRequest(`/api/unlikes/${encodeURIComponent(songId)}`, { method: 'DELETE' });
}

export async function getPlaylists(): Promise<PlaylistSummary[]> {
  const payload = await apiRequest<unknown>('/api/playlists');
  return unwrapArray(payload)
    .map(normalisePlaylist)
    .filter((playlist): playlist is PlaylistSummary => playlist !== null);
}

export async function createPlaylist(name: string): Promise<PlaylistSummary> {
  const payload = await apiRequest<unknown>('/api/playlists', {
    method: 'POST',
    body: { name },
  });
  const playlist = normalisePlaylist(payload);
  if (!playlist) throw new Error('The server returned an invalid playlist.');
  return playlist;
}

export async function getPlaylist(playlistId: string): Promise<PlaylistDetail> {
  const payload = await apiRequest<unknown>(`/api/playlists/${encodeURIComponent(playlistId)}`);
  const record = asRecord(payload);
  const playlist = normalisePlaylist(payload);
  if (!record || !playlist) throw new Error('The server returned an invalid playlist.');
  const songs: MusicTrack[] = Array.isArray(record.songs)
    ? record.songs
        .map(normaliseBackendSong)
        .filter((song): song is MusicTrack => song !== null)
    : [];

  return {
    _id: playlist._id,
    name: playlist.name,
    createdAt: playlist.createdAt,
    updatedAt: playlist.updatedAt,
    songs,
  };
}

export async function addSongToPlaylist(playlistId: string, songId: string): Promise<void> {
  await apiRequest(`/api/playlists/${encodeURIComponent(playlistId)}/songs`, {
    method: 'POST',
    body: { songId },
  });
}

export async function removeSongFromPlaylist(playlistId: string, songId: string): Promise<void> {
  await apiRequest(
    `/api/playlists/${encodeURIComponent(playlistId)}/songs/${encodeURIComponent(songId)}`,
    { method: 'DELETE' },
  );
}

export async function renamePlaylist(playlistId: string, name: string): Promise<void> {
  await apiRequest(`/api/playlists/${encodeURIComponent(playlistId)}`, {
    method: 'PATCH',
    body: { name },
  });
}

export async function deletePlaylist(playlistId: string): Promise<void> {
  await apiRequest(`/api/playlists/${encodeURIComponent(playlistId)}`, { method: 'DELETE' });
}

export async function getListeningHistory(): Promise<HistoryEntry[]> {
  const payload = await apiRequest<unknown>('/api/history');
  const record = asRecord(payload);
  const rows = Array.isArray(record?.history) ? record.history : unwrapArray(payload);
  return rows.reduce<HistoryEntry[]>((entries, entry) => {
    const row = asRecord(entry);
    if (!row) return entries;

    const song = normaliseBackendSong(row.song);
    if (!song) return entries;

    const timestamp = asString(row.timestamp);
    const id = asString(row._id) || `${song.id}-history-${timestamp ?? 'entry'}`;
    entries.push({ _id: id, song, ...(timestamp ? { timestamp } : {}) });
    return entries;
  }, []);
}

export async function recordListening(songId: string): Promise<void> {
  await apiRequest(`/api/history/${encodeURIComponent(songId)}`, { method: 'POST' });
}

export async function getListenCount(date: string): Promise<number> {
  const payload = await apiRequest<unknown>(`/api/listen-count/${encodeURIComponent(date)}`);
  const record = asRecord(payload);
  return typeof record?.listenCount === 'number' ? record.listenCount : 0;
}
