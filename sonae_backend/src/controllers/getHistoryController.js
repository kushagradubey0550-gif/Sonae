const getHistoryservice = require('../services/getHistory');

const getHistory = async (req, res) => {
  const userId = req.user.id;
  try {
    const history = await getHistoryservice(userId);
    res.status(200).json({ history });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching history', error });
  }
};

module.exports = getHistory;