//Temporary controller for testing song creation

const song = require('../models/song');

const createsonghandler = async (req, res) => {
  const { externalId, title, artist, album, duration } = req.body;

  try {
    const newSong = new song({
      externalId,
      title,
      artist,
      album,
      duration
    });
    await newSong.save();
    res.status(201).json(newSong);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error creating song' });
  }
};

module.exports = { createsonghandler };