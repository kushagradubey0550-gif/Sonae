const likedsong = require('../services/getlikesong');

const getlikehandler = async (req,res) =>{
  const userId = req.user.id;
  const songId = req.params.songId;

  try{
    const result = await likedsong(userId, songId);
    return res.status(200).json(result);
  }catch(error){
    console.error('Error finding liked song:', error);
    res.status(500).json({ message: 'Server error' });
  }

}

module.exports = getlikehandler;
