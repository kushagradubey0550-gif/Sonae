const removefromliked  = require('../services/unlike');

const unlikehandler = async (req,res) =>{
  const user = req.user.id;
  const song = req.params.songId;

  try{
    const check = await removefromliked(user, song);
    if(check.unliked){
      return res.status(200).json({message: 'Song unliked successfully'});
    }
    return res.status(404).json({message: 'Song was not liked'});
  }catch (error) {
    console.error('Error unliking song:', error);
    res.status(500).json({message: 'Server error'});
  }
}

module.exports = unlikehandler;