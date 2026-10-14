const mongoose = require('mongoose');

const albumSchema = new mongoose.Schema({
  externalId: {
    type: String,
    required: true,
    unique: true
  },
  title: {
    type: String,
    required: true,
  },
  artist:{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Artist',
    required: true
  },
  releaseDate: {
    type: Date,
  }
},{ timestamps: true });

const Album = mongoose.model('Album', albumSchema);
module.exports =Album;