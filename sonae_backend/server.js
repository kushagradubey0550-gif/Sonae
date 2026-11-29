const express = require('express');
const cors = require('cors');
const app = express();
const authRoutes = require('./src/routes/authRoutes');
require('dotenv').config();
const connectDB = require('./src/config/db');
const authMiddleware = require('./src/middleware/authMiddleware');
const playlistRoutes = require('./src/routes/playlistRoutes');
const getPlaylistRoutes = require('./src/routes/getplaylistRoutes');
const addSongRoutes = require('./src/routes/addsongRoutes');
const artistRoutes = require('./src/routes/artistRoutes');
const addSongToPlaylistRoutes = require('./src/routes/addSongToPlaylistRoute');
const songRoutes = require('./src/routes/songRoutes'); //temp
const getSinglePlaylistRoutes = require('./src/routes/getSinglePlaylistRoute');
const removeSongFromPlaylistRoutes = require('./src/routes/removeSongFromPlaylistRoute');
const deletePLaylistRoutes = require('./src/routes/deletePlaylistroute');
const renamePlaylistRoutes = require('./src/routes/renamePlaylistroute');
const likeRoutes = require('./src/routes/likedsong');
const unlikeRoutes = require('./src/routes/unlikesongRoute');
const getLikedSongRoute = require('./src/routes/getlikedSongRoute');
const getAllLikedSongRoute = require('./src/routes/getalllikesSongRoute');
const historyRoutes = require('./src/routes/histroyRoute');
const getHistoryRoutes = require('./src/routes/getHistoryRoute');
const getHistoryByDateRoutes = require('./src/routes/getHistorybydate');
const listenCountRoute = require('./src/routes/listenCountRoute');
const musicRoutes = require('./src/routes/musicRoutes');

connectDB();

app.use(cors());
app.use(express.json());
app.use('/api/auth', authRoutes);
app.use('/api/playlists', playlistRoutes);
app.use('/api/playlists',  getPlaylistRoutes);
app.use('/api/addsong', addSongRoutes);
app.use('/api/artists', artistRoutes);
app.use('/api/playlists', addSongToPlaylistRoutes);
app.use('/api/songs', songRoutes); //temp
app.use('/api/playlists', getSinglePlaylistRoutes);
app.use('/api/playlists', removeSongFromPlaylistRoutes);
app.use('/api/playlists', deletePLaylistRoutes);
app.use('/api/playlists', renamePlaylistRoutes);
app.use('/api/likes', likeRoutes);
app.use('/api/unlikes', unlikeRoutes);
app.use('/api/liked-songs', getLikedSongRoute);
app.use('/api/all-liked-songs', getAllLikedSongRoute);
app.use('/api', historyRoutes);
app.use('/api/history', getHistoryRoutes);
app.use('/api/history', getHistoryByDateRoutes);
app.use('/api', listenCountRoute);
app.use('/api/music', musicRoutes);


app.get('/', (req, res) => {
  res.send('Hello, World!');
});

app.get('/api/test', authMiddleware, (req, res) => {
  res.json({ message: 'This is a protected route', user: req.user });
});



const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});