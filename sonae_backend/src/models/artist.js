const mongoose = require('mongoose');

const artistSchema = new mongoose.Schema({
  externalId: { 
    type: String,
    required: true,
    unique: true
  },
  name: {
    type: String,
    required: true,
  },
  genre: {
    type: [String],
  }
},{ timestamps: true });

const Artist =mongoose.model('Artist', artistSchema);
module.exports = Artist;