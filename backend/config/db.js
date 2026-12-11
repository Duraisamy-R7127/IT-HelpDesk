const dns = require('dns');
const mongoose = require('mongoose');
const config = require('./env');

const connectDB = async () => {
  if (!config.mongodbUri) {
    console.warn('MONGODB_URI is not configured. Database operations will be unavailable.');
    return false;
  }

  try {
    if (config.mongodbUri.startsWith('mongodb+srv://')) {
      dns.setServers(['8.8.8.8', '1.1.1.1']);
    }

    const conn = await mongoose.connect(config.mongodbUri, {
      serverSelectionTimeoutMS: 5000,
    });
    console.log(`MongoDB connected: ${conn.connection.host}`);
    return true;
  } catch (error) {
    console.error('MongoDB connection error:', error.message);
    return false;
  }
};

module.exports = connectDB;
