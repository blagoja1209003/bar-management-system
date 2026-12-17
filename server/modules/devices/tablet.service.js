'use strict';

const prisma = require('../../config/prisma');
const tabletRepository = require('./tablet.repository');
const auditEventRepository = require('../events/auditEvent.repository');
const hash = require('../../lib/hash');
const ids = require('../../lib/ids');
const clock = require('../../lib/clock');
const tokens = require('../../lib/tokens');
const { NotFoundError, ConflictError, UnauthorizedError } = require('../../lib/errors');

function toPublicTablet(tablet) {
    return {
        id: tablet.id,
        establishmentId: tablet.establishmentId,
        deviceCode: tablet.deviceCode,
        displayName: tablet.displayName,
        status: tablet.status,
        registeredAt: tablet.registeredAt,
        lastSeenAt: tablet.lastSeenAt,
        revokedAt: tablet.revokedAt,
    };
}

const tabletService = {
    /**
   * Admin issues a new tablet record with a one-time registration key. The
   * plaintext key is returned ONLY in this response — only its hash is
   * stored. The physical device must call activateTablet with this key
   * before it can be used for anything else.
   */
    async registerTablet(actorEmployeeId, establishmentId, { deviceCode, displayName }) {
        return prisma.$transaction(async (tx) => {
            const existing = await tabletRepository.findByDeviceCode(establishmentId, deviceCode, tx);
            if (existing) {
                throw new ConflictError('DEVICE_CODE_TAKEN', 'A tablet with this device code already exists.');
            }

            const registrationKey = ids.uuid();
            const registrationKeyHash = await hash.create(registrationKey);

            const tablet = await tabletRepository.create(
                { establishmentId, deviceCode, displayName, registrationKeyHash, status: 'PENDING' },
                tx,
            );

            await auditEventRepository.record(tx, {
                establishmentId,
                actorEmployeeId,
                action: 'TABLET_REGISTERED',
                affectedEntityType: 'Tablet',
                affectedEntityId: tablet.id,
                newValuesJson: { deviceCode, displayName },
            });

            return { tablet: toPublicTablet(tablet), registrationKey };
        });
    },

    /** Called by the physical device itself — no employee auth, proves possession of the registration key. */
    async activateTablet(establishmentId, deviceCode, registrationKey) {
        const tablet = await tabletRepository.findByDeviceCode(establishmentId, deviceCode);
        if (!tablet) {
            throw new NotFoundError('TABLET_NOT_FOUND', 'No such tablet.');
        }
        if (tablet.status === 'REVOKED') {
            throw new ConflictError('TABLET_REVOKED', 'This tablet has been revoked.');
        }
        if (tablet.status === 'ACTIVE') {
            throw new ConflictError('TABLET_ALREADY_ACTIVE', 'This tablet is already active.');
        }

        const isValid = await hash.verify(tablet.registrationKeyHash, registrationKey);
        if (!isValid) {
            throw new UnauthorizedError('INVALID_REGISTRATION_KEY', 'The registration key is incorrect.');
        }

        const updated = await prisma.$transaction(async (tx) => {
            const result = await tabletRepository.update(tablet.id, { status: 'ACTIVE', registeredAt: clock.now() }, tx);
            await auditEventRepository.record(tx, {
                establishmentId,
                actorEmployeeId: null,
                action: 'TABLET_ACTIVATED',
                affectedEntityType: 'Tablet',
                affectedEntityId: tablet.id,
            });
            return result;
        });

        const tabletToken = tokens.issueTabletToken(updated);

        return { tablet: toPublicTablet(updated), tabletToken };
    },

    async getTablet(establishmentId, tabletId) {
        const tablet = await tabletRepository.findById(tabletId);
        if (!tablet || tablet.establishmentId !== establishmentId) {
            throw new NotFoundError('TABLET_NOT_FOUND', 'No such tablet.');
        }
        return toPublicTablet(tablet);
    },

    async listTablets(establishmentId, { skip, take } = {}) {
        const [tablets, total] = await Promise.all([
            tabletRepository.list(establishmentId, { skip, take }),
            tabletRepository.count(establishmentId),
        ]);
        return { tablets: tablets.map(toPublicTablet), total };
    },

    async updateTablet(actorEmployeeId, establishmentId, tabletId, { displayName }) {
        return prisma.$transaction(async (tx) => {
            const existing = await tabletRepository.findById(tabletId, tx);
            if (!existing || existing.establishmentId !== establishmentId) {
                throw new NotFoundError('TABLET_NOT_FOUND', 'No such tablet.');
            }

            const updated = await tabletRepository.update(tabletId, { displayName }, tx);

            await auditEventRepository.record(tx, {
                establishmentId,
                actorEmployeeId: null,
                action: 'TABLET_ACTIVATED',
                affectedEntityType: 'Tablet',
                affectedEntityId: tablet.id,
            });

            return toPublicTablet(updated);
        });
    },

    /** Revoking blocks all further worker actions from this device immediately (NFR-21) — including ending any active station assignment right now, not on next use. */
    async revokeTablet(actorEmployeeId, establishmentId, tabletId, reason) {
        return prisma.$transaction(async (tx) => {
            const existing = await tabletRepository.findById(tabletId, tx);
            if (!existing || existing.establishmentId !== establishmentId) {
                throw new NotFoundError('TABLET_NOT_FOUND', 'No such tablet.');
            }
            if (existing.status === 'REVOKED') {
                throw new ConflictError('TABLET_ALREADY_REVOKED', 'This tablet is already revoked.');
            }

            const updated = await tabletRepository.update(
                tabletId,
                { status: 'REVOKED', revokedAt: clock.now(), revocationReason: reason },
                tx,
            );

            await tx.tabletStationAssignment.updateMany({
                where: { tabletId, endedAt: null },
                data: { endedAt: clock.now(), endReason: 'TABLET_REVOKED' },
            });

            await auditEventRepository.record(tx, {
                establishmentId,
                actorEmployeeId,
                action: 'TABLET_REVOKED',
                affectedEntityType: 'Tablet',
                affectedEntityId: tabletId,
                reason,
            });

            return toPublicTablet(updated);
        });
    },
};

module.exports = tabletService;