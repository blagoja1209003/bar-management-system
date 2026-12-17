'use strict';
require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const { PrismaPg } = require('@prisma/adapter-pg');
const { Pool } = require('pg');

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

const ROLES = [
    { code: 'WORKER', name: 'Worker', description: 'Accepts and completes station tickets on shared tablets.' },
    { code: 'ADMINISTRATOR', name: 'Administrator', description: 'Manages configuration, reassignment, and reopen actions.' },
    { code: 'ANALYST', name: 'Analyst', description: 'Read-only access to analytics, reports, and history.' },
];

async function main() {
    const establishment = await prisma.establishment.upsert({
        where: { code: 'AURORA' },
        update: {},
        create: {
            code: 'AURORA',
            name: 'Aurora Bar',
            ianaTimeZone: 'Europe/Skopje',
            businessDayCutoff: new Date('1970-01-01T05:00:00Z'),
            opensAt: new Date('1970-01-01T16:00:00Z'),
            closesAt: new Date('1970-01-01T02:00:00Z'),
        },
    });
    console.log(`Establishment ready: ${establishment.name} (${establishment.id})`);

    for (const role of ROLES) {
        await prisma.role.upsert({
            where: { code: role.code },
            update: { name: role.name, description: role.description },
            create: role,
        });
    }
    console.log(`Roles ready: ${ROLES.map((r) => r.code).join(', ')}`);
}

main()
    .catch(async (e) => {
        console.error(e);
        await prisma.$disconnect();
        await pool.end();
        process.exit(1);
    })
    .finally(async () => {
        await pool.end();
        await prisma.$disconnect();
    });