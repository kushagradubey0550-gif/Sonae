
const Song = require('../models/song');
const getOrCreateArtist = require('./artistService');
const getOrCreateAlbum = require('./albumService');

const getOrCreateSong = async (songData) => {
  try {
    const {
      externalId,
      title,
      artists,
      album,
      duration
    } = songData;

    if (!externalId || !title) {
      throw new Error('Song externalId and title are required');
    }

    if (!Array.isArray(artists) || artists.length === 0) {
      throw new Error('At least one artist is required');
    }

    if (!Number.isFinite(duration) || duration < 0) {
      throw new Error('Valid song duration is required');
    }

    let song = await Song.findOne({ externalId })
    .populate({path : 'artists',select: 'externalId name'})
    .populate({path : 'album',select: 'externalId title'});

    if (song) {
      return song;
    }

    const artistDocs = await Promise.all(
      artists.map((artistData) =>
        getOrCreateArtist(artistData)
      )
    );

    const artistIds = artistDocs.map(
      (artist) => artist._id
    );

    let albumDoc = null;

    if (album) {
      albumDoc = await getOrCreateAlbum(
        album,
        artistIds[0]
      );
    }

    song = await Song.create({
      externalId,
      title,
      artists: artistIds,
      album: albumDoc?._id ?? null,
      duration
    });

  await song.populate({
    path: 'artists',
    select: 'externalId name'
  });

  await song.populate({
    path: 'album',
    select: 'externalId title'
  });

  return song;

  } catch (error) {
    console.error('Error finding or creating song:', error.message);
    throw error;
  }
};

module.exports = getOrCreateSong;
