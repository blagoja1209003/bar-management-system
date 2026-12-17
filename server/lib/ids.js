'use strict';

const { v4: uuidv4 } = require('uuid');

const ids = {
  uuid() {
    return uuidv4();
  },
  correlationId() {
    return uuidv4();
  },
};

module.exports = ids;