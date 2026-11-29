
const searchSongs = require('./musicService');
const getOrCreateSong = require('./songService');

const getSongFingerprint = (song) => {
  const title = String(song.title ?? '').toLowerCase().trim();
  const artists = (song.artists ?? []).map((a) => a.name.toLowerCase().trim()).sort().join('|');
  return `${title}::${artists}::${song.duration}`;
};

const musicCatalogService = async (query, page = 1, limit = 10) => {
  try {
    const response = await searchSongs(query, page, limit);

    const songsData = response.results;

    if (!Array.isArray(songsData)) {
      throw new Error('Invalid song data received');
    }
    
    const uniqueSongsData = [];
    const seenFingerprints = new Set();
    const seenExternalIds = new Set();

    for (const songData of songsData) {
      const externalId = songData?.externalId;

      if (!externalId) {
        console.warn('Skipping song without externalId');
        continue;
      }

      const fingerprint = getSongFingerprint(songData);

      if (seenExternalIds.has(externalId) || seenFingerprints.has(fingerprint)) {
        continue;
      }

      seenExternalIds.add(externalId);
      seenFingerprints.add(fingerprint);
      uniqueSongsData.push(songData);
    }

    const cachedSongs = [];

    for (const songData of uniqueSongsData) {
      try {
        const song = await getOrCreateSong(songData);
        cachedSongs.push(song);
      } catch (error) {
        console.error(
          `Error caching song ${songData.externalId}:`,
          error.message
        );
      }
    }

    // 4. Calculate pagination using original API results
    const hasMore =
      songsData.length > 0 &&
      response.start + songsData.length - 1 < response.total;

    // 5. Return catalog response
    return {
      total: response.total,
      start: response.start,
      page,
      limit,
      hasMore,
      results: cachedSongs
    };

  } catch (error) {
    console.error('Error in music catalog service:', error.message);
    throw error;
  }
};

module.exports = musicCatalogService;
