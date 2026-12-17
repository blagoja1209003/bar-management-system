'use strict';

const prisma = require('../../config/prisma');

const tabletRepository = {
    findById(id, tx = prisma){
        return tx.tablet.findUnique({where: {id}});
    },
    findByDeviceCode(establishmentId, deviceCode, tx = prisma){
        return tx.tablet.findUnique({where: {establishmentId_deviceCode: {establishmentId, deviceCode}}});
    },
    list(establishmentId, {skip = 0, take=50} = {}, tx=prisma){
        return tx.tablet.findMany({where: {establishmentId}, orderBy: {displayName: 'asc'}, skip, take});
    },
    count(establishmentId, tx = prisma){
        return tx.tablet.count({where: {establishmentId}});
    },
    create(data, tx = prisma){
        return tx.tablet.create({data});
    },
    update(id, data, tx = prisma) {
        return tx.tablet.update({where: {id}, data});
    },
    touchHeartbeat(id, tx = prisma){
        return tx.tablet.update({where: {id}, data: {lastSeenAt: new Date()}});
    }
};

module.exports = tabletRepository;