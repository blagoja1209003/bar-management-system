'use strict';

const { z } = require('zod');

const paymentConfirmationPayloadSchema = z.object({
  broj_na_naracka: z.coerce.number().int(),
  paid_at: z.coerce.date(),
});

module.exports = { paymentConfirmationPayloadSchema };