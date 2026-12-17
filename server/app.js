'use strict';
const express = require('express');
const cors = require('cors');
const pinoHttp = require('pino-http');
//const helmet = require('helmet');

const env = require('./config/env');
const logger = require('./config/logger');
const correlationId = require('./middleware/correlationId');
const errorHandler = require('./middleware/errorHandler');
const cookieParser = require('cookie-parser');
const { fixedOffsetJsonReplacer } = require('./lib/dates');

const healthRoutes = require('./routes/health.routes');
const employeeRoutes = require('./modules/identity/employee.routes');
const authRoutes = require('./modules/identity/auth.routes');
const deviceRoutes = require('./modules/devices/devices.routes');
const stationRoutes = require('./modules/stations/station.routes');
const catalogRoutes = require('./modules/catalog/catalog.routes');
const orderRoutes = require('./modules/orders/orders.routes');
const ticketRoutes = require('./modules/tickets/ticket.routes');
const historyRoutes = require('./modules/history/history.routes');
const sseRoutes = require('./realtime/sse.routes');
const sessionRoutes = require('./modules/identity/session.routes');
const workerRoutes = require('./modules/worker/worker.routes');
const managementRoutes = require('./modules/management/management.routes');
const prodAnalyticsRoutes = require('./modules/analytics/productAnalytics.routes');
const employeeAnalyticsRoutes = require('./modules/analytics/employeeAnalytics.routes');
const shiftAnalyticsRoutes = require('./modules/analytics/shiftAnalytics.routes');
const posRoutes = require('./modules/pos/posAdapter.routes');
const reviewRoutes = require('./modules/reviews/review.routes');
const paymentRoutes = require('./modules/payment/payment.routes');
const sortFieldRoutes = require('./modules/sortFields/sortField.routes');

function createApp() {
    const app = express();

    app.use(correlationId);

    app.use(
        pinoHttp({
            logger,
            genReqId: (req) => req.correlationId,
            customLogLevel: (req, res, err) => {
                if (err || res.statusCode >= 500) return 'error';
                if (res.statusCode >= 400) return 'warn';
                return 'info';
            },
            serializers: {
                req: (req) => ({ method: req.method, url: req.url }),
                res: (res) => ({ statusCode: res.statusCode }),
            },
        })
    );

    app.use(
        cors({
            origin: env.isProduction ? (env.corsAllowedOrigins.length > 0 ? env.corsAllowedOrigins : false) : true,
            credentials: true,
        })
    );

    app.use(express.json({
        limit: '1mb',
        verify: (req, res, buf) => {
            req.rawBody = buf;
        },
    })
    );
    app.use(cookieParser());

    app.set('json replacer', fixedOffsetJsonReplacer);

    app.use('/', healthRoutes);

    app.use('/api/auth', authRoutes);
    app.use('/api/session', sessionRoutes);
    app.use('/api/employees', employeeRoutes);
    app.use('/api/worker', workerRoutes);
    app.use('/api', deviceRoutes);      // tablets, work-sessions, tablet-station-assignments
    app.use('/api/stations', stationRoutes);
    app.use('/api', catalogRoutes);     // bar-tables, menu-categories, menu-items, routing-rules
    app.use('/api', orderRoutes);       // input-events, orders
    app.use('/api', ticketRoutes);      // stations/:stationId/tickets, tickets/:id
    app.use('/api', historyRoutes);     // ticket lines, responsibilities, workflow/audit events
    app.use('/api', sseRoutes);   // stations/:stationId/events
    app.use('/api/management', managementRoutes);
    app.use('/api/management/analytics/products', prodAnalyticsRoutes);
    app.use('/api/management/analytics/employees', employeeAnalyticsRoutes);
    app.use('/api/management/analytics/shifts', shiftAnalyticsRoutes);
    app.use('/api/sort-fields', sortFieldRoutes);

    app.use('/api/pos', posRoutes);
    app.use('/api/reviews', reviewRoutes);
    app.use('/api/payments', paymentRoutes);

    app.use((req, res) => {
        res.status(404).json({ error: { code: 'ROUTE_NOT_FOUND', message: 'No such route ' } });
    });

    app.use(errorHandler);

    return app;
}

module.exports = createApp;