'use strict';

const prisma = require('../../config/prisma');
const logger = require('../../config/logger');

const JOB_NAME = 'cleanup-idempotency-keys';
const RETENTION_DAYS = 7;

async function handler(){
    const cutoff = new Date(Date.now() - RETENTION_DAYS * 24 * 60 * 60 * 1000);
    const result = await prisma.idempotencyKey.deleteMany({
        where: {createdAt: {lt: cutoff}},
    });
    logger.info({deletedCount: result.count, cutoff}, 'Idempotency key cleanup complete.');
    return {deletedCount: result.count};
}

module.exports = {JOB_NAME, handler, cron: '0 3 * * *'};