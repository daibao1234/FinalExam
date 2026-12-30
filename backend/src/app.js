const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const { env } = require('./config/env');
const { getDbStatus } = require('./config/db');
const apiRoutes = require('./routes/api');
const webRoutes = require('./routes/webRoutes');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

const app = express();

// View engine (Pug)
app.set('view engine', 'pug');
app.set('views', path.join(__dirname, 'views'));

// Security headers (tắt CSP cứng để các script nội bộ Pug/JS hoạt động mượt)
app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// CORS
app.use(
  cors({
    origin: env.corsOrigin,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

if (env.nodeEnv !== 'test') {
  app.use(morgan(env.nodeEnv === 'production' ? 'combined' : 'dev'));
}

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false }));

// Static assets (kèm header chuẩn cho PWA manifest & Service Worker)
app.use(
  express.static(path.join(__dirname, 'public'), {
    setHeaders(res, filePath) {
      if (filePath.endsWith('.webmanifest')) {
        res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
      } else if (filePath.endsWith('sw.js')) {
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Service-Worker-Allowed', '/');
      }
    },
  })
);

// Public health check for Render/Railway HTTPS deployment
app.get('/health', (_req, res) => {
  res.status(200).json({
    data: {
      status: 'ok',
      service: 'contract-desk-backend',
      db: getDbStatus(),
      timestamp: new Date().toISOString(),
    },
  });
});

// RESTful API
app.use('/api', apiRoutes);

// Website Pug MVC routes
app.use('/', webRoutes);

// 404 & Error handlers
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
