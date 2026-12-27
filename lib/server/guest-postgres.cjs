const { randomBytes, randomUUID, createHash } = require('node:crypto');
const { query, one, transaction, table } = require('./postgres-store.cjs');
const YEAR = 365 * 86400000;
const canonicalName = name => name.normalize('NFKC').trim().replace(/\s+/gu, ' ').toLocaleLowerCase('en');
const validToken = token => /^[A-Za-z0-9_-]{43}$/.test(token || '');
const hash = token => createHash('sha256').update(token).digest('hex');
const readGuest = async (token, client) => validToken(token) ? await one(`SELECT g.*,s.authenticated AS session_authenticated FROM ${table('booking_guests')} g JOIN ${table('booking_guest_sessions')} s ON s.guest_id=g.id WHERE s.token_hash=$1 AND s.expires_at>$2`, [hash(token), Date.now()], client) || null : null;
async function legacyOwnerHash(token, client) {
  if (!validToken(token)) return null;
  const owner = hash(token);
  if (await one(`SELECT 1 FROM ${table('booking_legacy_claims')} WHERE owner_hash=$1`, [owner], client)) return null;
  return await one(`SELECT 1 FROM ${table('bookings')} WHERE visitor_hash=$1 LIMIT 1`, [owner], client) ? owner : null;
}
async function ownerHashForToken(token) {
  const guest = await readGuest(token);
  if (guest) return guest.password_hash && !guest.session_authenticated ? null : guest.owner_hash;
  return legacyOwnerHash(token);
}
async function createGuest(name, token) {
  return transaction(async client => {
    const id = randomUUID();
    await query(`INSERT INTO ${table('booking_guests')}(id,owner_hash,name,canonical_name,created_at) VALUES($1,$2,$3,$4,$5)`, [id, randomBytes(32).toString('hex'), name, canonicalName(name), new Date().toISOString()], client);
    await query(`INSERT INTO ${table('booking_guest_sessions')}(token_hash,guest_id,expires_at) VALUES($1,$2,$3)`, [hash(token), id, Date.now() + YEAR], client);
    return readGuest(token, client);
  });
}
async function ensureLegacyGuest(token) {
  const current = await readGuest(token); if (current) return current;
  const owner = await legacyOwnerHash(token); if (!owner) return null;
  return transaction(async client => {
    if (await one(`SELECT 1 FROM ${table('booking_legacy_claims')} WHERE owner_hash=$1`, [owner], client)) return readGuest(token, client);
    const old = await one(`SELECT name FROM ${table('bookings')} WHERE visitor_hash=$1 ORDER BY created_at DESC LIMIT 1`, [owner], client);
    const id = randomUUID(), name = String(old.name).trim().slice(0, 60) || 'Returning guest';
    await query(`INSERT INTO ${table('booking_guests')}(id,owner_hash,name,canonical_name,created_at) VALUES($1,$2,$3,$4,$5)`, [id, owner, name, canonicalName(name), new Date().toISOString()], client);
    await query(`INSERT INTO ${table('booking_legacy_claims')}(owner_hash,guest_id) VALUES($1,$2)`, [owner, id], client);
    await query(`INSERT INTO ${table('booking_guest_sessions')}(token_hash,guest_id,expires_at) VALUES($1,$2,$3)`, [owner, id, Date.now() + YEAR], client);
    return readGuest(token, client);
  });
}
async function renameGuest(token, name) {
  return transaction(async client => {
    const guest = await readGuest(token, client); if (!guest || guest.password_hash) throw new Error('guest_rename_denied');
    if (await one(`SELECT 1 FROM ${table('booking_guests')} WHERE canonical_name=$1 AND password_hash IS NOT NULL AND id!=$2`, [canonicalName(name), guest.id], client)) throw new Error('guest_name_taken');
    await query(`UPDATE ${table('booking_guests')} SET name=$1,canonical_name=$2 WHERE id=$3`, [name, canonicalName(name), guest.id], client);
    return readGuest(token, client);
  });
}
async function protectGuestInTransaction(token, passwordHash, client) {
  const guest = await readGuest(token, client); if (!guest) throw new Error('guest_required');
  if (guest.password_hash) { if (!guest.session_authenticated) throw new Error('guest_login_required'); return guest; }
  if (!passwordHash) throw new Error('guest_password_required');
  if (await one(`SELECT 1 FROM ${table('booking_guests')} WHERE canonical_name=$1 AND password_hash IS NOT NULL AND id!=$2`, [guest.canonical_name, guest.id], client)) throw new Error('guest_name_taken');
  await query(`UPDATE ${table('booking_guests')} SET password_hash=$1 WHERE id=$2`, [passwordHash, guest.id], client);
  await query(`UPDATE ${table('booking_guest_sessions')} SET authenticated=1 WHERE token_hash=$1`, [hash(token)], client);
  return readGuest(token, client);
}
async function protectExistingGuest(token, passwordHash) {
  return transaction(async client => {
    const guest = await readGuest(token, client);
    if (!guest || guest.password_hash || !await one(`SELECT 1 FROM ${table('bookings')} WHERE visitor_hash=$1 LIMIT 1`, [guest.owner_hash], client)) throw new Error('guest_password_not_needed');
    return protectGuestInTransaction(token, passwordHash, client);
  });
}
const findLoginGuest = async name => await one(`SELECT * FROM ${table('booking_guests')} WHERE canonical_name=$1 AND password_hash IS NOT NULL`, [canonicalName(name)]) || null;
const signInGuest = (guestId, token) => transaction(async client => {
  await query(`DELETE FROM ${table('booking_guest_sessions')} WHERE expires_at<=$1`, [Date.now()], client);
  await query(`INSERT INTO ${table('booking_guest_sessions')}(token_hash,guest_id,authenticated,expires_at) VALUES($1,$2,1,$3)`, [hash(token), guestId, Date.now() + YEAR], client);
  return readGuest(token, client);
});
async function signOutGuest(token) {
  if (!validToken(token)) return;
  await ensureLegacyGuest(token);
  await query(`DELETE FROM ${table('booking_guest_sessions')} WHERE token_hash=$1`, [hash(token)]);
}
async function guestInfo(guest) {
  if (!guest) return null;
  return { id: guest.id, name: guest.name, hasPassword: Boolean(guest.password_hash), signedIn: Boolean(guest.password_hash && guest.session_authenticated), hasBookings: Boolean(await one(`SELECT 1 FROM ${table('bookings')} WHERE visitor_hash=$1 LIMIT 1`, [guest.owner_hash])) };
}
module.exports = { canonicalName, readGuest, ownerHashForToken, createGuest, ensureLegacyGuest, renameGuest, protectGuestInTransaction, protectExistingGuest, findLoginGuest, signInGuest, signOutGuest, guestInfo };
