'use strict';

const prisma = require('../../config/prisma');

/**
 * One row per completed order-line, exactly matching the shape
 * ProductAnalyticsFunctions.js expects. Only COMPLETED tickets, only
 * lines mapped to a known MenuItem (unrouted/unmapped lines have no
 * stable productId and can't be analyzed). businessDate bounds pre-filter
 * at the DB level; the ported math re-derives its own per-row bucket
 * from completedAt as a second, independent check (matching the
 * reference implementation's own stated rationale).
 */
async function getCompletedProductRows(establishmentId, { fromDate, toDate }) {
  const rows = await prisma.stationTicketLine.findMany({
    where: {
      removedAt: null,
      orderLine: { mappedMenuItemId: { not: null } },
      stationTicket: {
        currentState: 'COMPLETED',
        completedAt: { not: null },
        station: { establishmentId },
        barOrder: { businessDate: { gte: new Date(fromDate), lte: new Date(toDate) } },
      },
    },
    include: {
      orderLine: { include: { mappedMenuItem: { include: { menuCategory: true } } } },
      stationTicket: {
        include: {
          barOrder: {
            select: {
              businessDate: true,
            }
          },
          workflowEvents: {
            where: { eventType: 'COMPLETED' },
            orderBy: { occurredAt: 'desc' },
            take: 1,
            include: { employee: true },
          },
          responsibilities: {
            select: {
              id: true,
              employeeId: true,
              startedAt: true,
            }
          }
        },
      },
    },
  });

  return rows.map((line) => {
    const ticket = line.stationTicket;
    const completedEvent = ticket.workflowEvents[0];
    const item = line.orderLine.mappedMenuItem;
    const completingResponsibility =
    ticket.responsibilities.find(
      (responsibility) =>
        responsibility.id ===
          ticket.currentResponsibilityId &&
        responsibility.employeeId ===
          completedEvent?.employeeId,
    );

    return {
      lineId: line.id,
      ticketId: ticket.id,
      productId: item.id,
      productName: item.name,
      categoryId: item.menuCategoryId,
      categoryName: item.menuCategory?.name ?? null,
      employeeId: completedEvent?.employee?.id ?? null,
      employeeName: completedEvent?.employee?.displayName ?? null,
      quantity: Number(line.routedQuantity),
      priceSold: item.unitSalePrice != null ? Number(item.unitSalePrice) : null,
      priceMade: item.unitCost != null ? Number(item.unitCost) : null,
      stationAvailableAt: ticket.stationAvailableAt.toISOString(),
      preparationStartedAt:
        completingResponsibility?.startedAt?.toISOString() ?? null,
      completedAt: ticket.completedAt.toISOString(),
      businessDate: ticket.barOrder.businessDate.toISOString().slice(0, 10),
    };
  });
}

async function listMenuCategories(establishmentId) {
  const categories = await prisma.menuCategory.findMany({ where: { establishmentId, isActive: true }, orderBy: { name: 'asc' } });
  return categories.map((c) => ({ id: c.id, name: c.name }));
}

async function listMenuItemsAsProducts(establishmentId) {
  const items = await prisma.menuItem.findMany({
    where: { establishmentId, isActive: true },
    include: { menuCategory: true },
    orderBy: { name: 'asc' },
  });
  return items.map((i) => ({ id: i.id, name: i.name, categoryId: i.menuCategoryId, categoryName: i.menuCategory?.name ?? null }));

}

module.exports = { getCompletedProductRows, listMenuCategories, listMenuItemsAsProducts };
