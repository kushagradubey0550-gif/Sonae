const Artist = require('../models/artist');

const getOrCreateArtist = async (artistData) => {
  try {
    const { externalId, name } = artistData;
    if (!externalId || !name) {
      throw new Error('Artist externalId and name are required');
    }
    
    let artist = await Artist.findOne({ externalId });

    if (artist) {
      return artist;
    }

    artist = await Artist.create({
      externalId,
      name
    });

    return artist;

  } catch (error) {
    console.error('Error finding or creating artist:', error.message);
    throw error;
  }
};

module.exports = getOrCreateArtist;
