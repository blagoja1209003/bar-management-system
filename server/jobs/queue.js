'use strict';

const PgBoss = require('pg-boss').PgBoss || require('pg-boss');
const env = require('../config/env');
const logger = require('../config/logger');

let boss = null;
let startPromise = null;

/**
 * A single shared pg-boss instance for the process, lazily started.
 * Reuses DATABASE_URL — pg-boss manages its own schema/tables inside the
 * same Postgres database, no separate infrastructure needed.
 */
const queue = {
  async start() {
    if (boss) return boss;
    if (startPromise) return startPromise;

    boss = new PgBoss({ connectionString: env.databaseUrl });
    boss.on('error', (err) => logger.error({ err }, 'pg-boss error'));

    startPromise = boss.start().then(() => {
      logger.info('Job queue started');
      return boss;
    });

    return startPromise;
  },

  async stop() {
    if (boss) {
      await boss.stop({ graceful: true, timeout: 10_000 });
      boss = null;
      startPromise = null;
    }
  },

  async getInstance() {
    if (!boss) await queue.start();
    return boss;
  },

  /** Used by /health — true once pg-boss has successfully started. */
  isRunning() {
    return boss !== null;
  },
};

module.exports = queue;