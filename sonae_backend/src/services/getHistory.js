const History = require('../models/history');

const getHistory = async (userId) => {
  try {
    const history = await History.find({ user: userId })
      .populate({
        path: 'song',
        populate: [
          { path: 'artists', select: 'name externalId' },
          { path: 'album', select: 'title externalId' }
        ]
      })
      .sort({ timestamp: -1 });
    return history;
  } catch (error) {
    throw new Error('Error fetching history');
  }
};

module.exports = getHistory;