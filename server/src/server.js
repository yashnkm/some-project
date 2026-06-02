'use strict';

const { createApp } = require('./app');
const config = require('./config');
const prisma = require('./db/prisma');
const { startPoller, stopPoller } = require('./jobs/signal-evaluator.job');

const app = createApp();

const server = app.listen(config.port, () => {
  console.log(`[server] listening on http://localhost:${config.port}`);
  startPoller();
});

/** Graceful shutdown: stop the timer, close HTTP, disconnect Prisma. */
async function shutdown(signal) {
  console.log(`\n[server] ${signal} received, shutting down...`);
  stopPoller();
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
