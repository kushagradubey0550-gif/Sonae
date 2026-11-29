const mongoose = require('mongoose');

const songSchema = new mongoose.Schema({
  externalId: {
    type: String,
    required: true,
    unique: true
  },
  title: {
    type: String,
    required: true,
  },
  artists: {
    type: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Artist'
    }],
    required: true,
    validate: {
      validator: function (artists) {
        return Array.isArray(artists) && artists.length > 0;
      },
      message: 'A song must have at least one artist'
    }
  },
  album: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Album'
  },
  duration: {
    type: Number,
    required: true
  },
  artworkUrl: {
    type: String,
    default: null
  }
},{ timestamps: true });

const Song = mongoose.model('Song', songSchema);
module.exports = Song;