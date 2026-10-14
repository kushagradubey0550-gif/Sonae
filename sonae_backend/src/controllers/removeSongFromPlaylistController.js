const Playlist = require('../models/playlist');

const removeSongFromPlaylisthandler = async (req, res) => {
  const { playlistId, songId } = req.params;
  const userId = req.user.id;
  try{
    const playlist = await Playlist.findById(playlistId);
    if (!playlist) {
      return res.status(404).json({ message: 'Playlist not found' });
    }
    if(playlist.owner.toString() !== userId) {
      return res.status(403).json({ message: 'Unauthorized' });
    }
    const songIndex = playlist.songs.findIndex((song) => song._id.toString() === songId);
    if (songIndex === -1) {
      return res.status(404).json({ message: 'Song not found in playlist' });
    }
    playlist.songs.splice(songIndex, 1);
    await playlist.save();

    return res.status(200).json({ message: 'Song removed from playlist' });

  } catch (error) {
    return res.status(500).json({ message: 'Internal server error' });
  }
}

module.exports = removeSongFromPlaylisthandler;

