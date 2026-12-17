'use strict';

const crypto = require('crypto');
const env = require('../config/env');

const pinHash = {
    lookupHash(pin){
        return crypto.createHmac('sha256', env.jwtSecret).update(pin).digest('hex');
    },
};

module.exports = pinHash;