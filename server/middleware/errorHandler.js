'use strict';

const { AppError } = require('../lib/errors');
const { correlationId } = require('../lib/ids');

function errorHandler(err, req, res, next){
    const log = req.log || require('../config/logger');

    if(err instanceof AppError){
        log.warn(
            {code: err.code, status: err.status, correlationId: req.correlationId},
            err.message
        );
        return res.status(err.status).json({
            error: {
                code: err.code,
                message: err.message,
                ...(err.details?{details: err.details}:{}),
            },
        });
    }

    log.error({err, correlationId: req.correlationId}, 'Unhandled error');
    return res.status(500).json({
        error: {
            code: 'INTERNAL_SERVER_ERROR',
            message: 'something went wrong. please try again',
        }
    });

}
module.exports = errorHandler;