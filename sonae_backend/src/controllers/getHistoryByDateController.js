const History = require('../services/gethistoryQuery');

const getlatestHistory = async (req, res) => {
  const userId = req.user.id;
  const date = req.params.date; // Get the date from query parameters
  try{
    const history = await History(userId, date);
    res.status(200).json({history});
  }catch (error) {
    console.error('Error fetching history:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = getlatestHistory;
