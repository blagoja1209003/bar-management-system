'use strict';

const workSessionService = require('../../modules/devices/workSession.service');
const logger = require('../../config/logger');

const JOB_NAME = 'end-abandoned-sessions';

async function handler() {
  const result = await workSessionService.endAbandonedSessions();
  logger.info({ endedCount: result.endedCount }, 'Abandoned session sweep complete');
  return result;
}

module.exports = { JOB_NAME, handler, cron: '*/30 * * * *' }; // every 30 minutes