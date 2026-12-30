const dotenv = require('dotenv');

dotenv.config();

const parseOrigins = (raw) => {
  if (!raw || raw.trim() === '*') return '*';
  return raw
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
};

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 3000,
  mongoUri: process.env.MONGODB_URI || '',
  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  corsOrigin: parseOrigins(process.env.CORS_ORIGIN),
  expiringSoonDays: Math.max(1, Number(process.env.EXPIRING_SOON_DAYS) || 30),
};

function validateEnv() {
  const missing = [];
  if (!env.mongoUri) missing.push('MONGODB_URI');
  if (!env.jwtSecret) missing.push('JWT_SECRET');
  if (missing.length > 0) {
    throw new Error(
      `Thiếu biến môi trường bắt buộc: ${missing.join(', ')}. Hãy kiểm tra file backend/.env (tham khảo .env.example).`
    );
  }
}

module.exports = { env, validateEnv };
