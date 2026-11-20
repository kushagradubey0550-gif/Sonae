const Album = require('../models/album');

const getOrCreateAlbum = async (albumData , artistId) => {
  try {
    const { externalId, title } = albumData;
    if (!externalId || !title || !artistId) {
      throw new Error('Album externalId and title are required');
    }

    let album = await Album.findOne({ externalId });

    if (album) {
      return album;
    }

    album = await Album.create({
      externalId,
      title,
      artist : artistId
    });

    return album;

  } catch (error) {
    console.error('Error finding or creating album:', error.message);
    throw error;
  }
};

module.exports = getOrCreateAlbum;