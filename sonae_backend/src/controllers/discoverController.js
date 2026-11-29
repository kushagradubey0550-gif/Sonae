const { getDiscover, getPlaylistDetail, getDailyMix } = require('../services/discoverService');

const discoverHandler = async (req, res) => {
  try {
    const data = await getDiscover();
    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error('Discover error:', error.message);
    return res.status(502).json({ success: false, message: 'Unable to load featured playlists' });
  }
};

const playlistDetailHandler = async (req, res) => {
  const { playlistId } = req.params;

  if (!/^\d+$/.test(playlistId)) {
    return res.status(400).json({ success: false, message: 'Invalid playlist ID' });
  }

  try {
    const data = await getPlaylistDetail(playlistId);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error('Playlist detail error:', error.message);
    return res.status(502).json({ success: false, message: 'Unable to load this playlist' });
  }
};

const dailyMixHandler = async (req, res) => {
  try {
    const data = await getDailyMix(req.user.id);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error('Daily mix error:', error.message);
    return res.status(502).json({ success: false, message: 'Unable to build your daily mix' });
  }
};

module.exports = { discoverHandler, playlistDetailHandler, dailyMixHandler };
