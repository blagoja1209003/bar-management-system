'use strict';

const { Router } = require('express');
const resolveSingleEstablishment = require('../../middleware/resolveSingleEstablishment');
const posApiKeyAuth = require('../../middleware/posApiKeyAuth');
const validate = require('../../middleware/validate');
const posAdapterController = require('./posAdapter.controller');
const { posOrderPayloadSchema } = require('./posAdapter.schemas');

const router = Router();

router.post('/orders', posApiKeyAuth, resolveSingleEstablishment, validate({ body: posOrderPayloadSchema }), posAdapterController.receiveOrder);

module.exports = router;