const Artist = require('../models/artist');

const artistHandler = async (req, res) => {
  try {
    const artist = new Artist(req.body);
    await artist.save();
    res.status(201).json(artist);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error creating artist' });
  }
};

module.exports = { artistHandler };
