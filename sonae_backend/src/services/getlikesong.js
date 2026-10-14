const Likedsong = require('../models/like');

const getlikedsong = async (userId, songId) => {
  try{
    const likedSong = await Likedsong.findOne({ user: userId, song: songId });
    if(likedSong){
      return {
        liked: true
      }
    }else{
      return {
        liked:false
      }
    }
    
  } catch (error) {
    console.error('Error fetching liked songs:', error);
    throw error;
  }

}

module.exports = getlikedsong;