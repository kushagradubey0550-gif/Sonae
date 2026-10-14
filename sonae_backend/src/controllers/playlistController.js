const Playlist = require('../models/playlist');

const createPlaylisthandler = async (req, res) => {
  let name = req.body.name;
  let userId = req.user.id;
  
  let playlist = new Playlist({
    name: name,
    owner: userId
  });

  try {
    let savedPlaylist = await playlist.save();
    res.status(201).json(savedPlaylist);
  } catch (error) {
    console.error("Error creating playlist:", error);
    res.status(500).json({ message: "Internal Server Error" });
  }

}

module.exports =  createPlaylisthandler ;