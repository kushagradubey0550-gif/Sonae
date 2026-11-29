const mongoose = require('mongoose');
const Song = require('../models/song');
const resolvePlaybackSource = require('./playbackResolverService');

const getSongPlayback = async (songId) => {
  // Validate MongoDB ID
  if (!mongoose.Types.ObjectId.isValid(songId)) {
    const error = new Error('Invalid song ID');
    error.statusCode = 400;
    throw error;
  }

  // Find song in database
  const song = await Song.findById(songId)
    .populate('artists', 'name')
    .populate('album', 'title');

  if (!song) {
    const error = new Error('Song not found');
    error.statusCode = 404;
    throw error;
  }

  // Resolve actual audio source
  const playback = await resolvePlaybackSource(song.externalId);

  // Return complete playback information
  return {
    song: {
      id: song._id,
      title: song.title,
      artists: song.artists,
      album: song.album,
      duration: song.duration
    },
    playback: {
      streamUrl: playback.streamUrl,
      mimeType: playback.mimeType,
      expiresAt: playback.expiresAt
    }
  };
};

module.exports = getSongPlayback;