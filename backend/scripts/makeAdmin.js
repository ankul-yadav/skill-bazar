/**
 * Run this script once to give admin access to a user.
 *
 * Usage:
 *   node scripts/makeAdmin.js your_email@gmail.com
 */
const mongoose = require('mongoose');
const dotenv   = require('dotenv');
dotenv.config();

const User = require('../models/User.model');

const email = process.argv[2];
if (!email) { console.error('Usage: node scripts/makeAdmin.js <email>'); process.exit(1); }

mongoose.connect(process.env.MONGO_URI).then(async () => {
  const user = await User.findOneAndUpdate({ email }, { isAdmin: true }, { new: true });
  if (!user) { console.error('User not found:', email); process.exit(1); }
  console.log(`✅ ${user.name} (${user.email}) is now an admin!`);
  process.exit(0);
}).catch(err => { console.error(err.message); process.exit(1); });
