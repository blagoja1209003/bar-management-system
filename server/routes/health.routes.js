'use strict';

const { Router } = require('express');
const prisma = require('../config/prisma');
const { hub } = require('../realtime/sse.hub');
const queue = require('../jobs/queue');

const router = Router();

router.get('/health', async (req, res) => {
  const startedAt = Date.now();
  let database = { status: 'unknown' };

  try {
    await prisma.$queryRaw`SELECT 1`;
    database = { status: 'ok', latencyMs: Date.now() - startedAt };
  } catch (err) {
    database = { status: 'error', message: err.message };
  }

  const overallStatus = database.status === 'ok' ? 'ok' : 'degraded';

  res.status(overallStatus === 'ok' ? 200 : 503).json({
    status: overallStatus,
    application: { status: 'ok', uptimeSeconds: Math.round(process.uptime()) },
    database,
    realtime: { status: 'ok', activeStationSubscriptions: hub.subscriberCount() },
    jobQueue: { status: queue.isRunning() ? 'ok' : 'not_running' },
    integrationLag: { status: 'not_configured' },
    reportDelivery: { status: 'not_configured' },
  });
});

module.exports = router;