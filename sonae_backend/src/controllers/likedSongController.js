const likedSong = require('../services/like');

const addLikedSong = async (req, res) => {
  const { songId } = req.params;
  const userId = req.user.id;

  try {
    const result = await likedSong(userId, songId);
    if (result.alreadyLiked) {
      return res.status(400).json({ message: 'Song already liked' });
    }
    res.status(201).json({ message: 'Song added to liked songs', data: result });
  } catch (error) {
    console.error('Error adding liked song:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports =  addLikedSong ;
