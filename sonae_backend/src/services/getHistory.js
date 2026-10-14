const History = require('../models/history');

const getHistory = async (userId) => {
  try {
    const history = await History.find({ user: userId }).populate('song').sort({ timestamp: -1 });
    return history;
  } catch (error) {
    throw new Error('Error fetching history');
  }
};

module.exports = getHistory;