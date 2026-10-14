const allLikeservice = require('../services/getalllikeSong');

const getLikedSonghandler = async (req, res) => {
  const userId = req.user.id;
  try{
    const result = await allLikeservice(userId);
    return res.status(200).json(result);
  }catch (error){
    return res.status(500).json({ message: 'Server error' });
  }

}

module.exports = getLikedSonghandler;