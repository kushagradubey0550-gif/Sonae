const getSongPlayback = require('../services/songPlaybackService');

const songPlaybackHandler = async (req, res) => {
  try {
    const { songId } = req.params;

    const result = await getSongPlayback(songId);

    return res.status(200).json({
      success: true,
      data: result
    });

  } catch (error) {
    console.error('Song playback error:', error.message);

    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || 'Unable to play song'
    });
  }
};

module.exports = { songPlaybackHandler };