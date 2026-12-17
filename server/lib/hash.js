'use strict';

const argon2 = require('argon2');

const ARGON2_OPTIONS = {
    type: argon2.argon2id,
    memoryCost: 32*1024,
    timeCost: 3,
    parallelism: 1,
};

const hash = {
    async create(plain){
        return argon2.hash(plain, ARGON2_OPTIONS);
    },
    async verify(hashValue, plain){
        if(!hashValue) return false;
        try{
            return await argon2.verify(hashValue, plain);
        }catch{
            return false;
        }
    },
};
module.exports = hash;