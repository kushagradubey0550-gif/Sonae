const Playlist = require('../models/playlist');

const renamePlaylistHandler = async (req, res) => {
  const { playlistId } = req.params;
  const { name } = req.body;
  try {
    const playlist = await Playlist.findById(playlistId);
    if (!playlist) {
      return res.status(404).json({ message: 'Playlist not found' });
    }
    if(playlist.owner.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Unauthorized' });
    }
    playlist.name = name;
    await playlist.save();
    res.status(200).json({ message: 'Playlist renamed', playlist });
  } catch (error) {
    console.error('Error renaming playlist:', error);
    res.status(500).json({ message: 'Server error' });
  }
}

module.exports = renamePlaylistHandler;