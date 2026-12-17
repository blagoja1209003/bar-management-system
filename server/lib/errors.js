'use strict';

class AppError extends Error {
    constructor(status, code, message, details) {
        super(message || code);
        this.name = 'AppError';
        this.status = status;
        this.code = code;
        this.details = details;
    }
}

class ValidationError extends AppError {
    constructor(code = 'BAD_REQUEST', message = 'The request was invalid.', details) {
        super(400, code, message, details);
        this.name = 'ValidationError';
    }
}
class UnauthorizedError extends AppError {
    constructor(code = 'UNAUTHORIZED', message = 'Authentication is required.') {
        super(401, code, message);
        this.name = 'UnauthorizedError';
    }
}

class ForbiddenError extends AppError {
    constructor(code = 'FORBIDDEN', message = 'You do not have permission to do this.') {
        super(403, code, message);
        this.name = 'ForbiddenError';
    }
}

class NotFoundError extends AppError {
    constructor(code = 'NOT_FOUND', message = 'The requested resource was not found.') {
        super(404, code, message);
        this.name = 'NotFoundError';
    }
}

class ConflictError extends AppError {
    constructor(code = 'CONFLICT', message = 'The request conflicts with the current state.') {
        super(409, code, message);
        this.name = 'ConflictError';
    }
}

class LockedError extends AppError {
    constructor(code = 'ACCOUNT_LOCKED', message = 'This account is temporarily locked.') {
        super(423, code, message);
        this.name = 'LockedError';
    }
}
module.exports = {
    AppError,
    ValidationError,
    UnauthorizedError,
    ForbiddenError,
    NotFoundError,
    ConflictError,
    LockedError,
};