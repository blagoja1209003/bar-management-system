'use strict';

const pino = require('pino');
const env = require('./env');
const path = require('node:path');

const logsDir = path.join(__dirname, '../logs');

const redactConfig = {
    paths: [
        'req.headers.authorization',
        'req.headers.cookie',
        '*.password',
        '*.credential',
        '*.workerSecretHash',
        '*.managementPasswordHash',
        '*.registrationKeyHash',
        '*.submissionKeyHash',
        '*.accessToken',
        '*.token',
        '*.refreshToken',
    ],
    censor: '[REDACTED]',
};

const targets = [
    {
        target: 'pino-roll',
        level: env.isProduction ? 'info' : 'debug',
        options: { file: path.join(logsDir, 'app'), frequency: 'daily', mkdir: true, extension: '.log', dateFormat: 'yyyy-MM-dd' },
    },
];

if (env.isProduction) {
    // Plain NDJSON to stdout — log aggregators expect this shape.
    targets.push({ target: 'pino/file', level: 'info', options: { destination: 1 } });
} else {
    // One clean, colorized line per log entry in the dev console.
    targets.push({
        target: 'pino-pretty',
        level: 'debug',
        options: { destination: 1, colorize: true, singleLine: true, translateTime: 'yyyy-mm-dd HH:MM:ss', ignore: 'pid,hostname' },
    });
}

const logger = pino({
    
    level: env.isProduction ? 'info' : 'debug',
    redact: redactConfig,
    timestamp: pino.stdTimeFunctions.isoTime,
  },
  pino.transport({ targets }),
);

module.exports = logger;