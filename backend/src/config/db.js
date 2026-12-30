const mongoose = require('mongoose');
const { env } = require('./env');

async function connectDB() {
  if (!env.mongoUri) {
    throw new Error('MONGODB_URI chưa được cấu hình.');
  }

  mongoose.set('strictQuery', true);

  await mongoose.connect(env.mongoUri, {
    serverSelectionTimeoutMS: 15000,
  });

  const conn = mongoose.connection;
  console.log(`[DB] Connected to MongoDB Atlas: ${conn.name} (${conn.host})`);
  return conn;
}

function getDbStatus() {
  const states = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  return states[mongoose.connection.readyState] || 'unknown';
}

module.exports = { connectDB, getDbStatus };
