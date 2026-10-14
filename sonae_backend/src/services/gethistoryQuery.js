const historymodel = require('../models/history');

const getHistoryByDate = async (userId, date) => {
  const startOfDay = new Date(`${date}T00:00:00+05:30`);
  const startOfNextDay = new Date(`${date}T00:00:00+05:30`);
  startOfNextDay.setDate(startOfNextDay.getDate() + 1);
  
  try {
    const history = await historymodel.find({ user:userId, 
      timestamp: { $gte: startOfDay, 
        $lt: startOfNextDay 
      } });
      console.log("date:", date);
      console.log("startOfDay:", startOfDay);
      console.log("startOfNextDay:", startOfNextDay);
    return history;
  } catch (error) {
    console.error('Error fetching history by date:', error);
    throw error;
  }
};

module.exports = getHistoryByDate;