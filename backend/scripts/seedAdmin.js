const connectDB = require('../config/db');
const User = require('../models/User');
const mongoose = require('mongoose');

const seedAdmin = async () => {
  const name = process.env.ADMIN_NAME || 'IT Helpdesk Admin';
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || '';

  if (!email || !password) {
    console.error(
      'Missing ADMIN_EMAIL or ADMIN_PASSWORD environment variables.\n' +
        'Usage (PowerShell):\n' +
        '  $env:ADMIN_EMAIL="admin@helpdesk.local"; $env:ADMIN_PASSWORD="StrongPassword123"; npm run seed:admin'
    );
    process.exit(1);
  }

  if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/.test(password)) {
    console.error(
      'ADMIN_PASSWORD must be at least 8 characters and include uppercase, lowercase, and a number.'
    );
    process.exit(1);
  }

  const connected = await connectDB();
  if (!connected) {
    console.error('Could not connect to MongoDB. Check MONGODB_URI in backend/.env.');
    process.exit(1);
  }

  try {
    const existing = await User.findOne({ email });
    if (existing) {
      existing.role = 'admin';
      existing.isActive = true;
      existing.password = password;
      await existing.save();
      console.log(`Updated existing admin account: ${email}`);
    } else {
      await User.create({
        name,
        email,
        password,
        role: 'admin',
        department: 'IT Administration',
        isActive: true,
      });
      console.log(`Created initial admin account: ${email}`);
    }
  } catch (error) {
    console.error('Failed to seed admin account:', error.message);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
  }
};

seedAdmin();
