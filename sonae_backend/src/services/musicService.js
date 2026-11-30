const decodeHtml = require('../utils/decodeHtml');

const MUSIC_API_BASE_URL = process.env.MUSIC_API_BASE_URL || 'http://127.0.0.1:3000';

const searchSongs = async (query, page = 1, limit = 10) => {
  try {
    const url = new URL('/api/search/songs', MUSIC_API_BASE_URL);
    url.searchParams.set('query', query);
    url.searchParams.set('page', page);
    url.searchParams.set('limit', limit);

    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`Music API returned status ${response.status}`);
    }

    const result = await response.json();

    if (!result.success || !Array.isArray(result.data?.results)) {
      throw new Error('Invalid music search response');
    }

    const songs = result.data.results.map((song) => ({
      externalId: song.id,
      title: decodeHtml(song.name),
      artists: (song.artists?.primary ?? [])
        .map((artist) => ({
          externalId: artist.id,
          name: decodeHtml(artist.name)
        }))
        .filter((artist) => artist.externalId && artist.name),
      album: song.album
      ? {
          externalId: song.album.id,
          title: decodeHtml(song.album.name)
        } : null,
      releaseDate: song.releaseDate ?? null,
      duration: song.duration ?? null,
      image: song.image ?? [],
    }));

    return {
      total: result.data.total,
      start: result.data.start,
      results: songs
    };
  } catch (error) {
    console.error('Error searching songs:', error.message);
    throw error;
  }
};

module.exports = searchSongs;
