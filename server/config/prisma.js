'use strict';

const { PrismaClient } = require('@prisma/client');
const { PrismaPg } = require('@prisma/adapter-pg');
const env = require('./env');
const logger = require('./logger');

const adapter = new PrismaPg({ connectionString: env.databaseUrl });

const prisma = new PrismaClient({
  adapter,
  log: env.isProduction
    ? [{ emit: 'event', level: 'error' }, { emit: 'event', level: 'warn' }]
    : [{ emit: 'event', level: 'warn' }, { emit: 'event', level: 'error' }],
});

prisma.$on('warn', (e) => logger.warn({ prisma: e }, 'Prisma warning'));
prisma.$on('error', (e) => logger.error({ prisma: e }, 'Prisma error'));

module.exports = prisma;