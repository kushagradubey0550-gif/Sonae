const History = require('../models/history');

const getListenCount = async (user, date) => {
  const startOfDay = new Date(date);
  const startOfNextDay = new Date(startOfDay);
  startOfNextDay.setDate(startOfNextDay.getDate() + 1);
  try {
    const listenCount = await History.countDocuments({ user, timestamp: { $gte: startOfDay,
    $lt: startOfNextDay } });
    return listenCount;
  }catch (error) {
    console.error('Error fetching listen count:', error);
    throw error;
  }
}

module.exports = getListenCount;