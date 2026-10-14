const History = require('../models/history');

const createHistory = async (user , song)=>{
  try {
    const history = await History.create({user, song});
    return history;
  } catch (error) {
    console.error('Error adding history:', error);
    throw new Error('Server error');
  }
}

module.exports =  createHistory;
