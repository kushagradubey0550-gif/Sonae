const playlistModel = require('../models/playlist');


const getSinglePlaylistHandler = async (req, res) => {
  const { playlistId } = req.params;
  try {
    const playlist = await playlistModel.findById(playlistId).populate({
      path: 'songs',
      populate: [
        { path: 'artists', select: 'name externalId' },
        { path: 'album', select: 'title externalId' }
      ]
    });
    if (!playlist) {
      return res.status(404).json({ message: 'Playlist not found' });
    }
    const playlistOwnerId = req.user.id;
    if (playlist.owner.toString() !== playlistOwnerId) {
      return res.status(403).json({ message: 'You do not have permission to view this playlist' });
    }
    res.status(200).json(playlist);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching playlist', error });
  }
}

module.exports = getSinglePlaylistHandler;