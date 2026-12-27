const { createHmac, timingSafeEqual } = require('node:crypto');
const { hasOwnerSession } = require('./booking-database.cjs');

async function isOwnerToken(token) {
  const secret = process.env.BOOKING_ADMIN_SESSION_SECRET || '';
  if ((process.env.BOOKING_ADMIN_PASSWORD?.length || 0) < 16 || secret.length < 32 || typeof token !== 'string') return false;
  const [expiry, nonce, signature, extra] = token.split('.');
  if (extra || !/^\d{13}$/.test(expiry || '') || !/^[A-Za-z0-9_-]{24}$/.test(nonce || '') || !/^[A-Za-z0-9_-]{43}$/.test(signature || '') || Number(expiry) <= Date.now()) return false;
  const expected = createHmac('sha256', secret).update(`${expiry}.${nonce}`).digest('base64url');
  return timingSafeEqual(Buffer.from(signature), Buffer.from(expected)) && Boolean(await hasOwnerSession(token));
}

module.exports = { isOwnerToken };
