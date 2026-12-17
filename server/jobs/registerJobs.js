'use strict';

const queue = require('./queue');
const logger = require('./../config/logger');
const cleanupIdempotencyKeys = require('./handlers/cleanupIdempotencyKeys.job');
const endAbandonedSessions = require('./handlers/endAbandonedSessions.job');
const endUnresponsiveTabletSessions = require('./handlers/endUnresponsiveTabletSessions.job');

const JOBS = [cleanupIdempotencyKeys, endAbandonedSessions, endUnresponsiveTabletSessions];

/**
 * Registers every job handler's worker function and, for jobs that define
 * a cron schedule, sets up the recurring send. Call this once after
 * queue.start() during server boot. Adding a new job later means: create
 * a handlers/*.job.js file exporting { JOB_NAME, handler, cron? }, then
 * add it to the JOBS array above — nothing else changes.
 */
async function registerJobs() {
  const boss = await queue.getInstance();

  for (const job of JOBS) {
    await boss.createQueue(job.JOB_NAME);
    logger.info({ jobName: job.JOB_NAME }, 'Queue created (or already existed)');

    await boss.work(job.JOB_NAME, async ([pgBossJob]) => job.handler(pgBossJob?.data));
    logger.info({ jobName: job.JOB_NAME }, 'Registered job worker');

    if (job.cron) {
      await boss.schedule(job.JOB_NAME, job.cron, {}, { tz: 'UTC' });
      logger.info({ jobName: job.JOB_NAME, cron: job.cron }, 'Scheduled recurring job');
    }
  }
}

module.exports = registerJobs;