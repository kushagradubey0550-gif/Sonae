export type MusicArtist = {
  id?: string;
  name: string;
};

export type MusicTrack = {
  id: string;
  externalId: string;
  title: string;
  artists: MusicArtist[];
  album?: string | null;
  albumId?: string | null;
  duration?: number | null;
  artworkUrl?: string | null;
  streamUrl?: string | null;
};

export type MusicSearchPage = {
  page: number;
  total: number;
  start: number;
  hasMore: boolean;
  results: MusicTrack[];
};

/** A ready-made JioSaavn playlist (Trending, Pop, Punjabi…). */
export type MusicCollection = {
  id: string;
  title: string;
  songCount: number;
  artworkUrl: string | null;
};

export type DiscoverGenre = {
  key: string;
  label: string;
  collection: MusicCollection | null;
};

export type DiscoverData = {
  trending: MusicCollection[];
  genres: DiscoverGenre[];
};

export type SessionUser = {
  name?: string;
  email: string;
};
