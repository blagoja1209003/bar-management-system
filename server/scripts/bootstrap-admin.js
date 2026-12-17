'use strict';

// Usage:
//   node scripts/bootstrap-admin.js --establishmentId=<uuid> --username=owner \
//     --firstName=Ana --lastName=Petrova --email=owner@bar.example --password='...'
require('dotenv').config();
const employeeService = require('../modules/identity/employee.service');

function parseArgs() {
  const args = {};
  for (const arg of process.argv.slice(2)) {
    const [key, value] = arg.replace(/^--/, '').split('=');
    args[key] = value;
  }
  return args;
}

async function main() {
  const args = parseArgs();
  const required = ['establishmentId', 'username', 'firstName', 'lastName', 'email', 'password'];
  for (const field of required) {
    if (!args[field]) throw new Error(`Missing --${field}`);
  }

  const employee = await employeeService.bootstrapAdministrator({
    establishmentId: args.establishmentId,
    employeeNumber: args.employeeNumber || '0001',
    username: args.username,
    firstName: args.firstName,
    lastName: args.lastName,
    email: args.email,
    password: args.password,
  });

  console.log('Administrator created:', employee.id, employee.username);
}

main()
  .catch((err) => {
    console.error('Bootstrap failed:', err.message);
    process.exitCode = 1;
  })
  .finally(() => process.exit());