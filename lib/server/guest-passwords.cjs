const { scrypt, randomBytes, timingSafeEqual } = require('node:crypto');
const { promisify } = require('node:util');
const derive = promisify(scrypt);
const options = { N: 131072, r: 8, p: 1, maxmem: 256 * 1024 * 1024 };
const dummy = `scrypt1:${Buffer.alloc(16).toString('base64url')}:${Buffer.alloc(64).toString('base64url')}`;
async function hashPassword(password) {
  const salt = randomBytes(16), key = await derive(password, salt, 64, options);
  return `scrypt1:${salt.toString('base64url')}:${key.toString('base64url')}`;
}
async function verifyPassword(password, encoded) {
  const [format, saltText, keyText] = (encoded || dummy).split(':');
  if (format !== 'scrypt1' || !saltText || !keyText) return false;
  const salt = Buffer.from(saltText, 'base64url'), expected = Buffer.from(keyText, 'base64url');
  if (salt.length !== 16 || expected.length !== 64) return false;
  const actual = await derive(password, salt, 64, options);
  return timingSafeEqual(actual, expected) && Boolean(encoded);
}
module.exports = { hashPassword, verifyPassword };
