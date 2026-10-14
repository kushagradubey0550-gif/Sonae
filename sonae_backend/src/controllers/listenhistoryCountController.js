const countService = require('../services/listenCount');

const getListenCountController = async (req, res) => {
  const user = req.user.id;
  const date = req.params.date;
   
  try {
    const listenCount =  await countService(user, date);
    res.status(200).json({ listenCount });
  }catch (error) {
    console.error('Error in getListenCountController:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

module.exports = getListenCountController;