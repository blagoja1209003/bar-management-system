'use strict';

require('dotenv').config();
const fs = require('node:fs');
const path = require('node:path');
const { Client } = require('pg');

async function main() {
  const sql = fs.readFileSync(path.join(__dirname, '../prisma/manual-constraints.sql'), 'utf8');
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    await client.query(sql);
    console.log('manual-constraints.sql applied successfully.');
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error('Failed to apply manual constraints:', err.message);
  process.exitCode = 1;
});