'use strict';

const workSessionService = require('../../modules/devices/workSession.service');
const logger = require('../../config/logger');

const JOB_NAME = 'end-unresponsive-tablet-sessions';

async function handler() {
  const result = await workSessionService.endSessionsForUnresponsiveTablets();
  logger.info({ endedCount: result.endedCount }, 'Unresponsive-tablet session sweep complete');
  return result;
}

module.exports = { JOB_NAME, handler, cron: '*/2 * * * *' }; // every 2 minutes — fine-grained enough to catch a 5-minute timeout promptly