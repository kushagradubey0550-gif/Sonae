const createHistory = require('../services/history');

const addHistory = async (req, res) => {
  const  user  = req.user.id;
  const  song  = req.params.songId;
 
  try {
    const history = await createHistory(user, song);
    res.status(201).json({ message: 'History created successfully', history }); 
  }catch (error){
    res.status(500).json({ message: 'Error creating history', error });
  }
};

module.exports = addHistory;