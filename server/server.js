const env = require('./config/env');
const logger = require('./config/logger');
const prisma = require('./config/prisma');
const createApp = require('./app');
const queue = require('./jobs/queue');
const registerJobs = require('./jobs/registerJobs');

const app = createApp();

let server;
(async () => {
  await queue.start();
  await registerJobs();

  server = app.listen(env.port, () => {
    logger.info({ port: env.port, nodeEnv: env.nodeEnv }, 'Bar Management backend listening');
  });

})().catch((err) => {
  logger.error({err}, 'Failed to start server');
  process.exit(1);
});

async function shutdown(signal) {
  logger.info({ signal }, 'Shutting down');
  server.close(async () => {
    await queue.stop();
    await prisma.$disconnect();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

process.on('unhandledRejection', (reason) => {
  logger.error({ err: reason }, 'Unhandled promise rejection');
});