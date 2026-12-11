const app = require('./app');
const config = require('./config/env');
const connectDB = require('./config/db');
const { initRedis, closeRedis } = require('./services/cache/redisClient');

const startServer = async () => {
  await connectDB();
  await initRedis();

  const server = app.listen(config.port, () => {
    console.log(`IT Helpdesk backend running in ${config.nodeEnv} mode on port ${config.port}`);
  });

  const shutdown = async () => {
    await closeRedis();
    server.close(() => process.exit(0));
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
  process.on('unhandledRejection', (err) => {
    console.error('Unhandled Promise Rejection:', err.message);
    server.close(() => process.exit(1));
  });
};

startServer();
