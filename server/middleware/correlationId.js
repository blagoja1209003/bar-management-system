'use strict';

const ids = require('../lib/ids');

const HEADER = 'x-correlation-id';

function correlationId(req, res, next){
    const incoming = req.headers[HEADER];
    req.correlationId = typeof incming === 'string' && incoming.length > 0 ? incoming : ids.correlationId();
    res.setHeader(HEADER, req.correlationId);
    next();
}
module.exports = correlationId;