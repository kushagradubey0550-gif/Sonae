const  Playlist = require('../models/playlist');


const deletePlaylisthandler = async (req, res) => {
  const { playlistId } = req.params;
  try {
    const playlist = await Playlist.findById(playlistId);
    if (!playlist) {
      return res.status(404).json({ message: 'Playlist not found' });
    }
    if(playlist.owner.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Unauthorized' });
    }
    await Playlist.findByIdAndDelete(playlistId);
    res.status(200).json({ message: 'Playlist deleted' });
  }catch (error) {
    console.error('Error deleting playlist:', error);
    res.status(500).json({ message: 'Server error' });
  }
}

module.exports = deletePlaylisthandler;