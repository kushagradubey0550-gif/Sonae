const like = require('../models/like');

const addLikedSong = async (user, song) => {
  
  try {
    const existinglike = await like.findOne({user, song});
    // Check if the song is already liked by the user
    if(existinglike){
      return {
        alreadyLiked: true
      };
    }else{
      await like.create({user, song});
      return {
        alreadyLiked: false
      };
    }
  }catch (error) {
    console.error('Error adding liked song:', error);
    throw new Error('Server error');
  }

}

module.exports = addLikedSong;