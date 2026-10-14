const Playlist = require('../models/playlist');

const addSongToPlaylistHandler = async (req, res) => {
  const playlistId = req.params.playlistId;
  const songId = req.body.songId;
  const userId = req.user.id;

  try {
    const playlist = await Playlist.findById(playlistId);
    
    if(!playlist){
      return res.status(404).json({ message: 'Playlist not found' });
    }

    if(playlist.owner.toString() !== userId){
      return res.status(403).json({ message: 'You are not the owner of this playlist' });
    
    }
    playlist.songs.push(songId);
    await playlist.save();
    res.status(200).json({ message: 'Song added to playlist' });
  }catch(error){
    console.error(error);
    res.status(500).json({ message: 'Error adding song to playlist' });
  }
};

module.exports = addSongToPlaylistHandler;
  
