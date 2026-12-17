'use strict';

const { z } = require('zod');

/**
 * Field names inside `artikli` were described in English only — exact
 * JSON keys weren't given. Guessed to match the Macedonian-style pattern
 * of the other fields. CONFIRM against the real POS payload; this is the
 * only file that references them.
 */
const posArtikalSchema = z
  .object({
    sifra: z.union([z.string(), z.number()]).optional(),   // guessed: item id/code
    naziv: z.string().optional(),                           // guessed: item name
    kolicina: z.coerce.number().positive(),                 // guessed: quantity
  })
  .refine((data) => Boolean(data.sifra) || Boolean(data.naziv), {
    message: 'Each artikal must have at least an id (sifra) or a name (naziv).',
  });

const posOrderPayloadSchema = z.object({
  broj_na_naracka: z.coerce.number().int(),
  artikli: z.array(posArtikalSchema).min(1),
  komentar: z.string().optional(),
  created_at: z.coerce.date(),
});

module.exports = { posOrderPayloadSchema };