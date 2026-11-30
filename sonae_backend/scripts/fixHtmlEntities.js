// One-time cleanup: songs/artists/albums saved before decodeHtml was added
// still contain codes like &quot; in the database.
//
//   node scripts/fixHtmlEntities.js          -> only shows what would change
//   node scripts/fixHtmlEntities.js --apply  -> saves the fixes
require('dotenv').config();
const mongoose = require('mongoose');
const Song = require('../src/models/song');
const Artist = require('../src/models/artist');
const Album = require('../src/models/album');
const decodeHtml = require('../src/utils/decodeHtml');

const apply = process.argv.includes('--apply');
const HAS_CODE = /&(amp|quot|#0?39|lt|gt);/;

const fixCollection = async (Model, field) => {
  const docs = await Model.find({ [field]: HAS_CODE }).select(field);
  for (const doc of docs) {
    const fixed = decodeHtml(doc[field]);
    console.log(`  ${doc[field]}  ->  ${fixed}`);
    if (apply) await Model.updateOne({ _id: doc._id }, { $set: { [field]: fixed } });
  }
  return docs.length;
};

const main = async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log(apply ? 'APPLYING fixes' : 'DRY RUN (add --apply to save)');

  console.log('Songs:');
  const songs = await fixCollection(Song, 'title');
  console.log('Artists:');
  const artists = await fixCollection(Artist, 'name');
  console.log('Albums:');
  const albums = await fixCollection(Album, 'title');

  console.log(`\n${apply ? 'Fixed' : 'Would fix'}: ${songs} songs, ${artists} artists, ${albums} albums`);
  await mongoose.disconnect();
};

main().catch(async (error) => {
  console.error('Cleanup failed:', error.message);
  await mongoose.disconnect();
  process.exit(1);
});
