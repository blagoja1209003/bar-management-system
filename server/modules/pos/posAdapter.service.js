'use strict';

const prisma = require('../../config/prisma');
const menuItemRepository = require('../catalog/menuItem.repository');
const inputEventService = require('../orders/inputEvent.service');

function slugify(text) {
  return text.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

async function resolveMenuItemCode(establishmentId, { sifra, naziv }) {
  if (sifra) {
    const byCode = await menuItemRepository.findByCode(establishmentId, String(sifra));
    if (byCode) return byCode.code;
  }
  if (naziv) {
    const match = await prisma.menuItem.findFirst({
      where: { establishmentId, isActive: true, name: { equals: naziv, mode: 'insensitive' } },
    });
    if (match) return match.code;
  }
  return null; // unresolved — the line is still recorded, just ends up unrouted until catalog/routing is fixed
}

const posAdapterService = {
  async receivePosOrder(establishment, payload, correlationId) {
    const resolvedLines = await Promise.all(
      payload.artikli.map(async (artikal, index) => {
        const menuItemCode = await resolveMenuItemCode(establishment.id, artikal);
        const externalLineId = artikal.sifra
          ? String(artikal.sifra)
          : artikal.naziv
          ? slugify(artikal.naziv)
          : `line-${index}`;

        return {
          externalLineId,
          externalItemId: artikal.sifra ? String(artikal.sifra) : undefined,
          menuItemCode: menuItemCode || undefined,
          sourceItemName: artikal.naziv || String(artikal.sifra),
          quantity: artikal.kolicina,
        };
      }),
    );

    const canonicalPayload = {
      sourceType: 'POS',
      idempotencyKey: `pos-order-${payload.broj_na_naracka}`,
      eventType: 'ORDER_CREATED',
      sourceOccurredAt: payload.created_at,
      order: {
        externalOrderId: String(payload.broj_na_naracka),
        sourceCreatedAt: payload.created_at,
        sourceStatus: 'OPEN',
        comment: payload.komentar,
        lines: resolvedLines,
      },
    };

    return inputEventService.receiveInputEvent(establishment.id, establishment, canonicalPayload, correlationId);
  },
};

module.exports = posAdapterService;