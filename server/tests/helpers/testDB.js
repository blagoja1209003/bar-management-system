'use strict';

require('dotenv').config();
const { execSync } = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');
const { Client } = require('pg');

function requireTestDatabaseUrl() {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) {
    throw new Error(
      'TEST_DATABASE_URL is not set. Create a local test database and set TEST_DATABASE_URL in your .env before running integration/e2e tests.',
    );
  }
  return url;
}

async function applyManualConstraints(connectionString) {
  const sql = fs.readFileSync(path.resolve(__dirname, '../../prisma/manual-constraints.sql'), 'utf8');
  const client = new Client({ connectionString });
  await client.connect();
  try {
    await client.query(sql);
  } catch (err) {
    // ADD CONSTRAINT / CREATE INDEX statements will fail with "already
    // exists" on repeat runs against a DB that already has them applied —
    // that's expected once a run has already succeeded once, so don't
    // treat it as fatal. Anything else, rethrow.
    if (!/already exists/i.test(err.message)) {
      throw err;
    }
  } finally {
    await client.end();
  }
}

async function start() {
  const testUrl = requireTestDatabaseUrl();
  process.env.DATABASE_URL = testUrl;

  const projectRoot = path.resolve(__dirname, '../..');
  execSync('npx prisma migrate deploy', { cwd: projectRoot, env: process.env, stdio: 'inherit' });

  await applyManualConstraints(testUrl);

  const prisma = require('../../config/prisma');
  await resetDatabase(prisma);
  return prisma;
}

async function resetDatabase(prisma) {
  const tables = await prisma.$queryRaw`
    SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename != '_prisma_migrations';
  `;
  const tableList = tables.map((t) => `"${t.tablename}"`).join(', ');
  if (tableList) {
    await prisma.$executeRawUnsafe(`TRUNCATE TABLE ${tableList} RESTART IDENTITY CASCADE;`);
  }
}

async function stop() {
  const prisma = require('../../config/prisma');
  await prisma.$disconnect();
}

module.exports = { start, stop, resetDatabase };