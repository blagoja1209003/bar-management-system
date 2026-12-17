'use strict';

const prisma = require('../../config/prisma');
const workSessionRepository = require('./workSession.repository');
const auditEventRepository = require('../events/auditEvent.repository');
const tabletRepository = require('./tablet.repository');
const { NotFoundError, ConflictError, ForbiddenError } = require('../../lib/errors');
const env = require('../../config/env');
const ids = require('../../lib/ids');
const { hub } = require('../../realtime/sse.hub');

function toPublicWorkSession(session) {
    return {
        id: session.id,
        establishmentId: session.establishmentId,
        employeeId: session.employeeId,
        startedFromTabletId: session.startedFromTabletId,
        endedFromTabletId: session.endedFromTabletId,
        startIdentityMethod: session.startIdentityMethod,
        startedAt: session.startedAt,
        endedAt: session.endedAt,
        endReason: session.endReason,
    };
}
async function releaseAcceptedTicketsForSession(tx, workSessionId, reason, correlationId) {
    const openResponsibilities = await tx.ticketResponsibility.findMany({
        where: { workSessionId, endedAt: null },
        include: { stationTicket: true },
    });

    const affectedStations = new Map();

    for (const responsibility of openResponsibilities) {
        const ticket = responsibility.stationTicket;
        if (ticket.currentState !== 'ACCEPTED') continue; // already completed/cancelled/reassigned elsewhere

        const releaseEvent = await tx.workflowEvent.create({
            data: {
                stationTicketId: ticket.id,
                stationId: ticket.stationId,
                workSessionId,
                eventType: 'RELEASED',
                previousState: 'ACCEPTED',
                newState: 'NEW',
                reason,
                idempotencyKey: ids.uuid(),
                correlationId,
            },
        });

        await tx.ticketResponsibility.update({
            where: { id: responsibility.id },
            data: { endedAt: new Date(), endWorkflowEventId: releaseEvent.id },
        });

        const updateResult = await tx.stationTicket.updateMany({
            where: { id: ticket.id, version: ticket.version, currentState: 'ACCEPTED' },
            data: { currentState: 'NEW', currentResponsibilityId: null, version: { increment: 1 } },
        });

        if (updateResult.count === 1) {
            const station = await tx.station.update({
                where: { id: ticket.stationId },
                data: { queueRevision: { increment: 1 } },
                select: { queueRevision: true },
            });
            affectedStations.set(ticket.stationId, station.queueRevision);
        }
    }

    return Array.from(affectedStations.entries()).map(([stationId, queueRevision]) => ({ stationId, queueRevision }));
}

function publishReleases(establishmentId, releasedStations, correlationId) {
    for (const { stationId, queueRevision } of releasedStations) {
        hub.publish(stationId, establishmentId, 'operations-changed', { reason: 'TICKET_RELEASED', queueRevision }, correlationId);
    }
}

const workSessionService = {
    async startWorkSession(employeeId, establishmentId, tabletId, identityMethod, correlationId) {
        return prisma.$transaction(async (tx) => {
            const openSession = await workSessionRepository.findOpenByEmployee(employeeId, tx);
            if (openSession)
                throw new ConflictError('WORK_SESSION_ALREADY_OPEN', 'This employee is already on shift.');

            const tablet = await tabletRepository.findById(tabletId, tx);
            if (!tablet || tablet.establishmentId !== establishmentId)
                throw new NotFoundError('TABLET_NOT_FOUND', 'No such tablet.');
            if (tablet.status !== 'ACTIVE')
                throw new ForbiddenError('TABLET_NOT_ACTIVE', 'This tablet is not active.');

            const session = await workSessionRepository.create(
                { establishmentId, employeeId, startedFromTabletId: tabletId || null, startIdentityMethod: identityMethod, correlationId },
                tx,
            );

            await auditEventRepository.record(tx, {
                establishmentId,
                actorEmployeeId: employeeId,
                action: 'WORK_SESSION_STARTED',
                affectedEntityType: 'WorkSession',
                affectedEntityId: session.id,
            });

            return toPublicWorkSession(session);
        });
    },

    async getCurrentSession(establishmentId, employeeId) {
        const session = await workSessionRepository.findOpenByEmployee(employeeId);
        if (!session || session.establishmentId !== establishmentId)
            throw new NotFoundError('NO_OPEN_WORK_SESSION', 'This employee is not currently on shift.');

        return toPublicWorkSession(session);
    },

    async endWorkSession(establishmentId, employeeId, workSessionId, tabletId, reason, correlationId = ids.uuid()) {
        const { session: publicSession, releasedStations } = await prisma.$transaction(async (tx) => {
            const session = await workSessionRepository.findById(workSessionId, tx);
            if (!session || session.establishmentId !== establishmentId) {
                throw new NotFoundError('WORK_SESSION_NOT_FOUND', 'No such work session.');
            }
            if (session.employeeId !== employeeId) {
                throw new ForbiddenError('FORBIDDEN', 'You may only end your own session.');
            }
            if (session.endedAt) {
                throw new ConflictError('WORK_SESSION_ALREADY_ENDED', 'This session has already ended.');
            }

            const updated = await workSessionRepository.end(
                workSessionId,
                { endedAt: new Date(), endedFromTabletId: tabletId ?? null, endReason: reason ?? null },
                tx,
            );

            await tx.tabletStationAssignment.updateMany({
                where: { workSessionId, endedAt: null },
                data: { endedAt: new Date(), endReason: 'WORK_SESSION_ENDED' },
            });

            const releasedStations = await releaseAcceptedTicketsForSession(
                tx, workSessionId, 'Employee logged out before finishing this order.', correlationId,
            );

            await auditEventRepository.record(tx, {
                establishmentId,
                actorEmployeeId: employeeId,
                action: 'WORK_SESSION_ENDED',
                affectedEntityType: 'WorkSession',
                affectedEntityId: workSessionId,
                reason,
            });

            return { session: toPublicWorkSession(updated), releasedStations };
        });

        publishReleases(establishmentId, releasedStations, correlationId);
        return publicSession;
    },
    async endExpiredSession(employeeId, correlationId = ids.uuid()) {
        const result = await prisma.$transaction(async (tx) => {
            const session = await workSessionRepository.findOpenByEmployee(employeeId, tx);
            if (!session) return null;

            const updated = await workSessionRepository.end(
                session.id,
                { endedAt: new Date(), endReason: 'TOKEN_EXPIRED' },
                tx,
            );

            await tx.tabletStationAssignment.updateMany({
                where: { workSessionId: session.id, endedAt: null },
                data: { endedAt: new Date(), endReason: 'TOKEN_EXPIRED' },
            });

            const releasedStations = await releaseAcceptedTicketsForSession(
                tx, session.id, "Employee's session expired before finishing this order.", correlationId,
            );

            await auditEventRepository.record(tx, {
                establishmentId: session.establishmentId,
                actorEmployeeId: employeeId,
                action: 'WORK_SESSION_ENDED',
                affectedEntityType: 'WorkSession',
                affectedEntityId: session.id,
                reason: 'Access token expired',
            });

            return { session: updated, establishmentId: session.establishmentId, releasedStations };
        });

        if (result) publishReleases(result.establishmentId, result.releasedStations, correlationId);
        return result?.session ?? null;
    },
    async getOrStartWorkSession(employeeId, establishmentId, tabletId, identityMethod, correlationId) {
        const existing = await workSessionRepository.findOpenByEmployee(employeeId);
        if (existing && existing.establishmentId == establishmentId) {
            return toPublicWorkSession(existing);
        }
        return this.startWorkSession(employeeId, establishmentId, tabletId, identityMethod, correlationId);
    },
    async endAbandonedSessions() {
        const cutoff = new Date(Date.now() - env.maxWorkSessionHours * 60 * 60 * 1000);
        const stale = await prisma.workSession.findMany({ where: { endedAt: null, startedAt: { lt: cutoff } } });

        for (const session of stale) {
            const correlationId = ids.uuid();
            const releasedStations = await prisma.$transaction(async (tx) => {
                await workSessionRepository.end(session.id, { endedAt: new Date(), endReason: 'ABANDONED_SESSION_SWEEP' }, tx);
                await tx.tabletStationAssignment.updateMany({
                    where: { workSessionId: session.id, endedAt: null },
                    data: { endedAt: new Date(), endReason: 'ABANDONED_SESSION_SWEEP' },
                });

                const released = await releaseAcceptedTicketsForSession(
                    tx, session.id, `Session abandoned for over ${env.maxWorkSessionHours} hours before this order was finished.`, correlationId,
                );

                await auditEventRepository.record(tx, {
                    establishmentId: session.establishmentId,
                    actorEmployeeId: session.employeeId,
                    action: 'WORK_SESSION_ENDED',
                    affectedEntityType: 'WorkSession',
                    affectedEntityId: session.id,
                    reason: `No activity for over ${env.maxWorkSessionHours} hours`,
                });

                return released;
            });

            publishReleases(session.establishmentId, releasedStations, correlationId);
        }

        return { endedCount: stale.length };
    },
    async forceEndWorkSession(establishmentId, actorEmployeeId, targetEmployeeId, reason, correlationId = ids.uuid()) {
        const { session: publicSession, releasedStations } = await prisma.$transaction(async (tx) => {
            const session = await workSessionRepository.findOpenByEmployee(targetEmployeeId, tx);
            if (!session || session.establishmentId !== establishmentId) {
                throw new NotFoundError('WORK_SESSION_NOT_FOUND', 'This employee is not currently signed in.');
            }

            const updated = await workSessionRepository.end(
                session.id,
                { endedAt: new Date(), endReason: reason ?? 'Signed out by manager' },
                tx,
            );

            await tx.tabletStationAssignment.updateMany({
                where: { workSessionId: session.id, endedAt: null },
                data: { endedAt: new Date(), endReason: 'FORCED_SIGN_OUT' },
            });

            const releasedStations = await releaseAcceptedTicketsForSession(
                tx, session.id, 'Employee was signed out by a manager before finishing this order.', correlationId,
            );

            await auditEventRepository.record(tx, {
                establishmentId,
                actorEmployeeId,
                action: 'EMPLOYEE_FORCE_SIGNED_OUT',
                affectedEntityType: 'WorkSession',
                affectedEntityId: session.id,
                reason,
            });

            return { session: toPublicWorkSession(updated), releasedStations };
        });

        publishReleases(establishmentId, releasedStations, correlationId);
        return publicSession;
    },
    async endSessionsForUnresponsiveTablets() {
        const cutoff = new Date(Date.now() - env.tabletHeartbeatTimeoutMinutes * 60 * 1000);

        const staleSessions = await prisma.workSession.findMany({
            where: {
                endedAt: null,
                startedFromTabletId: { not: null },
                startedFromTablet: { lastSeenAt: { lt: cutoff } },
            },
            include: { startedFromTablet: true },
        });

        for (const session of staleSessions) {
            const correlationId = ids.uuid();
            const releasedStations = await prisma.$transaction(async (tx) => {
                await workSessionRepository.end(session.id, { endedAt: new Date(), endReason: 'TABLET_HEARTBEAT_TIMEOUT' }, tx);
                await tx.tabletStationAssignment.updateMany({
                    where: { workSessionId: session.id, endedAt: null },
                    data: { endedAt: new Date(), endReason: 'TABLET_HEARTBEAT_TIMEOUT' },
                });

                const released = await releaseAcceptedTicketsForSession(
                    tx, session.id, `The tablet went unresponsive for over ${env.tabletHeartbeatTimeoutMinutes} minutes before this order was finished.`, correlationId,
                );

                await auditEventRepository.record(tx, {
                    establishmentId: session.establishmentId,
                    actorEmployeeId: session.employeeId,
                    action: 'WORK_SESSION_ENDED',
                    affectedEntityType: 'WorkSession',
                    affectedEntityId: session.id,
                    reason: `Tablet "${session.startedFromTablet.deviceCode}" stopped responding for over ${env.tabletHeartbeatTimeoutMinutes} minutes`,
                });

                return released;
            });

            publishReleases(session.establishmentId, releasedStations, correlationId);
        }

        return { endedCount: staleSessions.length };
    },
};
module.exports = workSessionService;