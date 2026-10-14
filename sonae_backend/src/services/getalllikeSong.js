const allLike = require('../models/like');

const getAllLike = async (userId) => {
  try {
    const likedSongs = await allLike.find({user : userId}).populate('song');
    return likedSongs;
  } catch (error) {
    console.error('Error finding all liked songs:', error);
    throw new Error('Error finding all liked songs');
  }
}

module.exports = getAllLike;
