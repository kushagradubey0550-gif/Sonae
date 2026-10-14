const likedSong = require('../models/like');

const unlikeSong = async (user, song) => {
  try{
    const checklike = await likedSong.findOne({user, song});
    if(checklike){
      await likedSong.deleteOne({user, song});
      return{
        unliked: true
      }
    }else{
      return{
        unliked: false,
      }
    }
  }catch (error) {
    console.error('Error unliking song:', error);
    throw new Error('Server error');
  }
}

module.exports = unlikeSong;
