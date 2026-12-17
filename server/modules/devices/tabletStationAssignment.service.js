'use strict';

const prisma = require('../../config/prisma');
const tabletStationAssignmentRepository = require('./tabletStationAssignment.repository');
const tabletRepository = require('./tablet.repository');
const workSessionRepository = require('./workSession.repository');
const stationRepository = require('../stations/station.repository');
const auditEventRepository = require('../events/auditEvent.repository');
const { NotFoundError, ConflictError, ForbiddenError } = require('../../lib/errors');
const { hub } = require('../../realtime/sse.hub');

function toPublicAssignment(assignment) {
    return {
        id: assignment.id,
        establishmentId: assignment.establishmentId,
        tabletId: assignment.tabletId,
        stationId: assignment.stationId,
        defaultEmployeeId: assignment.defaultEmployeeId,
        workSessionId: assignment.workSessionId,
        assignedAt: assignment.assignedAt,
        endedAt: assignment.endedAt,
    };
}

const tabletStationAssignmentService = {
    async assignTabletToStation(establishmentId, employeeId, { tabletId, stationId }, correlationId) {
        const result = await prisma.$transaction(async (tx) => {
            const tablet = await tabletRepository.findById(tabletId, tx);
            if (!tablet || tablet.establishmentId !== establishmentId)
                throw new NotFoundError('TABLET_NOT_FOUND', 'No such tablet.');
            if (tablet.status !== 'ACTIVE')
                throw new ForbiddenError('TABLET_NOT_ACTIVE', 'This tablet is not active.');

            const station = await stationRepository.findById(stationId, tx);
            if (!station || station.establishmentId !== establishmentId || !station.isActive)
                throw new NotFoundError('STATION_NOT_FOUND', 'No such active station.');

            const session = await workSessionRepository.findOpenByEmployee(employeeId, tx);
            if (!session || session.establishmentId !== establishmentId) {
                throw new ConflictError('WORK_SESSION_NOT_OPEN', 'This employee is not currently on shift.');
            }

            const workSessionId = session.id;

            const employeeAlreadyDefaultElsewhere = await tabletStationAssignmentRepository.findActiveByEmployee(employeeId, tx);
            if (employeeAlreadyDefaultElsewhere && employeeAlreadyDefaultElsewhere.tabletId !== tabletId) {
                throw new ConflictError(
                    'EMPLOYEE_ALREADY_ASSIGNED',
                    'This employee is already the active default worker on another tablet.',
                );
            }

            // Assigning a new station to this tablet replaces whatever it was
            // showing before — close the prior assignment, if any, first.
            const priorForTablet = await tabletStationAssignmentRepository.findActiveByTablet(tabletId, tx);
            if (priorForTablet) {
                await tabletStationAssignmentRepository.end(priorForTablet.id, { endedAt: new Date(), endReason: 'REASSIGNED_STATION' }, tx);
            }

            const assignment = await tabletStationAssignmentRepository.create(
                { establishmentId, tabletId, stationId, defaultEmployeeId: employeeId, workSessionId, correlationId },
                tx,
            );

            await auditEventRepository.record(tx, {
                establishmentId,
                actorEmployeeId: employeeId,
                action: 'TABLET_STATION_ASSIGNED',
                affectedEntityType: 'TabletStationAssignment',
                affectedEntityId: assignment.id,
                newValuesJson: { tabletId, stationId },
            });

            const queueRevision = await stationRepository.bumpRevision(stationId, tx);

            return { assignment: toPublicAssignment(assignment), queueRevision };
        });

        hub.publish(stationId, establishmentId, 'operations-changed', { reason: 'STATION_ASSIGNED', queueRevision: result.queueRevision }, correlationId);
        return result.assignment;
    },

    async getActiveForTablet(establishmentId, tabletId) {
        const assignment = await tabletStationAssignmentRepository.findActiveByTablet(tabletId);
        if (!assignment || assignment.establishmentId !== establishmentId)
            throw new NotFoundError('NO_ACTIVE_ASSIGNMENT', 'This tablet has no active station assignment.');

        return toPublicAssignment(assignment);
    },

    async endAssignment(establishmentId, employeeId, assignmentId, reason) {
        return prisma.$transaction(async (tx) => {
            const assignment = await tabletStationAssignmentRepository.findById(assignmentId, tx);
            if (!assignment || assignment.establishmentId !== establishmentId)
                throw new NotFoundError('ASSIGNMENT_NOT_FOUND', 'No such tablet-station assignment.');
            if (assignment.defaultEmployeeId !== employeeId)
                throw new ForbiddenError('FORBIDDEN', 'You may only end your own station assignment.');
            if (assignment.endedAt)
                throw new ConflictError('ASSIGNMENT_ALREADY_ENDED', 'This assignment has already ended.');

            const updated = await tabletStationAssignmentRepository.end(
                assignmentId,
                { endedAt: new Date(), endReason: reason ?? 'WORKER_ENDED' },
                tx,
            );

            return toPublicAssignment(updated);
        });
    },
};

module.exports = tabletStationAssignmentService;