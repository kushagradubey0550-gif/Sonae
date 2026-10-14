const Playlist = require('../models/playlist');

const getPlaylisthandler = async (req, res) => {
  let userId = req.user.id;
  
  try {
    let playlists = await Playlist.find({ owner: userId });
    res.status(200).json(playlists);
  }catch (error) {
    console.error("Error fetching playlists:", error);
    res.status(500).json({ message: "Internal Server Error" });
  }
  
};

module.exports =  getPlaylisthandler ;

