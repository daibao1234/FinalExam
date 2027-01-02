const { env, validateEnv } = require('./src/config/env');
const { connectDB } = require('./src/config/db');
const app = require('./src/app');

async function startServer() {
  validateEnv();
  await connectDB();

  app.listen(env.port, () => {
    console.log(`[SERVER] Contract Desk running on http://localhost:${env.port} (${env.nodeEnv})`);
    console.log(`[SERVER] Landing Page:  http://localhost:${env.port}/`);
    console.log(`[SERVER] Website Login: http://localhost:${env.port}/login`);
    console.log(`[SERVER] Health check:  http://localhost:${env.port}/health`);
  });
}

startServer().catch((err) => {
  console.error('[FATAL] Failed to start server:', err.message);
  process.exit(1);
});
