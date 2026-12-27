const { randomBytes, randomUUID } = require('node:crypto');
const { getDatabase, visitorHash } = require('./booking-database.cjs');
const prepared = new WeakSet();
const YEAR = 365 * 86400000;
const canonicalName = name => name.normalize('NFKC').trim().replace(/\s+/gu, ' ').toLocaleLowerCase('en');
function database() {
  const db = getDatabase();
  if (!prepared.has(db)) {
    db.exec(`
      CREATE TABLE IF NOT EXISTS booking_guests (id TEXT PRIMARY KEY,owner_hash TEXT NOT NULL UNIQUE,name TEXT NOT NULL,canonical_name TEXT NOT NULL,password_hash TEXT,created_at TEXT NOT NULL);
      CREATE UNIQUE INDEX IF NOT EXISTS booking_guest_names ON booking_guests(canonical_name) WHERE password_hash IS NOT NULL;
      CREATE TABLE IF NOT EXISTS booking_guest_sessions (token_hash TEXT PRIMARY KEY,guest_id TEXT NOT NULL,authenticated INTEGER NOT NULL DEFAULT 0,expires_at INTEGER NOT NULL);
      CREATE INDEX IF NOT EXISTS booking_guest_session_guest ON booking_guest_sessions(guest_id);
      CREATE TABLE IF NOT EXISTS booking_legacy_claims (owner_hash TEXT PRIMARY KEY,guest_id TEXT NOT NULL);
    `); prepared.add(db);
  }
  return db;
}
const validToken = token => /^[A-Za-z0-9_-]{43}$/.test(token || '');
function readGuest(token) {
  if (!validToken(token)) return null;
  return database().prepare('SELECT g.*,s.authenticated AS session_authenticated FROM booking_guests g JOIN booking_guest_sessions s ON s.guest_id=g.id WHERE s.token_hash=? AND s.expires_at>?').get(visitorHash(token), Date.now()) || null;
}
function legacyOwnerHash(token) {
  if (!validToken(token)) return null;
  const db = database(), hash = visitorHash(token);
  if (db.prepare('SELECT 1 FROM booking_legacy_claims WHERE owner_hash=?').get(hash)) return null;
  return db.prepare('SELECT 1 FROM bookings WHERE visitor_hash=? LIMIT 1').get(hash) ? hash : null;
}
function ownerHashForToken(token) {
  const guest = readGuest(token);
  if (guest) return guest.password_hash && !guest.session_authenticated ? null : guest.owner_hash;
  return legacyOwnerHash(token);
}
function createGuest(name, token) {
  const db = database(), id = randomUUID(), now = new Date().toISOString();
  db.exec('BEGIN IMMEDIATE');
  try {
    db.prepare('INSERT INTO booking_guests(id,owner_hash,name,canonical_name,created_at) VALUES(?,?,?,?,?)').run(id, randomBytes(32).toString('hex'), name, canonicalName(name), now);
    db.prepare('INSERT INTO booking_guest_sessions(token_hash,guest_id,expires_at) VALUES(?,?,?)').run(visitorHash(token), id, Date.now() + YEAR);
    db.exec('COMMIT'); return readGuest(token);
  } catch (error) { db.exec('ROLLBACK'); throw error; }
}
function ensureLegacyGuest(token) {
  const current = readGuest(token); if (current) return current;
  const hash = legacyOwnerHash(token); if (!hash) return null;
  const db = database(); db.exec('BEGIN IMMEDIATE');
  try {
    const claimed = db.prepare('SELECT 1 FROM booking_legacy_claims WHERE owner_hash=?').get(hash);
    if (claimed) { db.exec('COMMIT'); return readGuest(token); }
    const old = db.prepare('SELECT name FROM bookings WHERE visitor_hash=? ORDER BY created_at DESC LIMIT 1').get(hash);
    const id = randomUUID(), name = String(old.name).trim().slice(0, 60) || 'Returning guest';
    db.prepare('INSERT INTO booking_guests(id,owner_hash,name,canonical_name,created_at) VALUES(?,?,?,?,?)').run(id, hash, name, canonicalName(name), new Date().toISOString());
    db.prepare('INSERT INTO booking_legacy_claims(owner_hash,guest_id) VALUES(?,?)').run(hash, id);
    db.prepare('INSERT INTO booking_guest_sessions(token_hash,guest_id,expires_at) VALUES(?,?,?)').run(hash, id, Date.now() + YEAR);
    db.exec('COMMIT'); return readGuest(token);
  } catch (error) { db.exec('ROLLBACK'); throw error; }
}
function renameGuest(token, name) {
  const guest = readGuest(token); if (!guest || guest.password_hash) throw new Error('guest_rename_denied');
  const taken = database().prepare('SELECT 1 FROM booking_guests WHERE canonical_name=? AND password_hash IS NOT NULL AND id!=?').get(canonicalName(name), guest.id);
  if (taken) throw new Error('guest_name_taken');
  database().prepare('UPDATE booking_guests SET name=?,canonical_name=? WHERE id=?').run(name, canonicalName(name), guest.id);
  return readGuest(token);
}
function protectGuestInTransaction(token, passwordHash) {
  const guest = readGuest(token); if (!guest) throw new Error('guest_required');
  if (guest.password_hash) { if (!guest.session_authenticated) throw new Error('guest_login_required'); return guest; }
  if (!passwordHash) throw new Error('guest_password_required');
  const db = database();
  if (db.prepare('SELECT 1 FROM booking_guests WHERE canonical_name=? AND password_hash IS NOT NULL AND id!=?').get(guest.canonical_name, guest.id)) throw new Error('guest_name_taken');
  db.prepare('UPDATE booking_guests SET password_hash=? WHERE id=?').run(passwordHash, guest.id);
  db.prepare('UPDATE booking_guest_sessions SET authenticated=1 WHERE token_hash=?').run(visitorHash(token));
  return readGuest(token);
}
function protectExistingGuest(token, passwordHash) {
  const guest = readGuest(token); if (!guest || guest.password_hash || !database().prepare('SELECT 1 FROM bookings WHERE visitor_hash=? LIMIT 1').get(guest.owner_hash)) throw new Error('guest_password_not_needed');
  const db = database(); db.exec('BEGIN IMMEDIATE');
  try { const updated = protectGuestInTransaction(token, passwordHash); db.exec('COMMIT'); return updated; } catch (error) { db.exec('ROLLBACK'); throw error; }
}
const findLoginGuest = name => database().prepare('SELECT * FROM booking_guests WHERE canonical_name=? AND password_hash IS NOT NULL').get(canonicalName(name)) || null;
function signInGuest(guestId, token) {
  const db = database();
  db.prepare('DELETE FROM booking_guest_sessions WHERE expires_at<=?').run(Date.now());
  db.prepare('INSERT INTO booking_guest_sessions(token_hash,guest_id,authenticated,expires_at) VALUES(?,?,1,?)').run(visitorHash(token), guestId, Date.now() + YEAR);
  return readGuest(token);
}
function signOutGuest(token) { if (validToken(token)) { ensureLegacyGuest(token); database().prepare('DELETE FROM booking_guest_sessions WHERE token_hash=?').run(visitorHash(token)); } }
function guestInfo(guest) {
  if (!guest) return null;
  return { id: guest.id, name: guest.name, hasPassword: Boolean(guest.password_hash), signedIn: Boolean(guest.password_hash && guest.session_authenticated), hasBookings: Boolean(database().prepare('SELECT 1 FROM bookings WHERE visitor_hash=? LIMIT 1').get(guest.owner_hash)) };
}
module.exports = { canonicalName, readGuest, ownerHashForToken, createGuest, ensureLegacyGuest, renameGuest, protectGuestInTransaction, protectExistingGuest, findLoginGuest, signInGuest, signOutGuest, guestInfo };
