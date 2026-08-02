const crypto = require('crypto');

const hashPassword = (password) => new Promise((resolve, reject) => {
    const salt = crypto.randomBytes(16).toString('hex');
    crypto.scrypt(password, salt, 64, (error, derivedKey) => {
        if (error) return reject(error);
        resolve(`${salt}:${derivedKey.toString('hex')}`);
    });
});

const comparePassword = (password, stored) => new Promise((resolve, reject) => {
    const [salt, hash] = String(stored || '').split(':');
    if (!salt || !hash) return resolve(false);
    crypto.scrypt(password, salt, 64, (error, derivedKey) => {
        if (error) return reject(error);
        const actual = Buffer.from(hash, 'hex');
        resolve(actual.length === derivedKey.length && crypto.timingSafeEqual(actual, derivedKey));
    });
});

module.exports = { hashPassword, comparePassword };
