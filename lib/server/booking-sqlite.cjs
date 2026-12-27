// Shared by Next's API and the local gateway. Requires Node 22.13+.
const { DatabaseSync } = require('node:sqlite');
const { mkdirSync } = require('node:fs');
const path = require('node:path');
const { createHash, randomUUID } = require('node:crypto');
let database;

function getDatabase() {
  if (database) return database;
  const directory = path.resolve(process.env.BOOKING_DATA_DIR || path.join(process.cwd(), '.data'));
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  database = new DatabaseSync(path.join(directory, 'bookings.sqlite'));
  database.exec(`
    PRAGMA journal_mode=WAL;
    PRAGMA busy_timeout=5000;
    CREATE TABLE IF NOT EXISTS bookings (
      id TEXT PRIMARY KEY, visitor_hash TEXT NOT NULL, project_id TEXT NOT NULL,
      name TEXT NOT NULL, interests TEXT NOT NULL, requested_start TEXT NOT NULL,
      created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','confirmed','cancelled')),
      starts_at TEXT, ends_at TEXT, owner_note TEXT NOT NULL DEFAULT '',
      CHECK(status != 'confirmed' OR (starts_at IS NOT NULL AND ends_at IS NOT NULL AND starts_at < ends_at))
    );
    CREATE INDEX IF NOT EXISTS bookings_visitor ON bookings(visitor_hash, created_at);
    CREATE UNIQUE INDEX IF NOT EXISTS bookings_request ON bookings(visitor_hash, project_id, requested_start) WHERE status != 'cancelled';
    CREATE TABLE IF NOT EXISTS booking_runtime (
      id INTEGER PRIMARY KEY CHECK(id=1), project_id TEXT, app_url TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS booking_limits (key TEXT PRIMARY KEY, count INTEGER NOT NULL, expires_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS booking_owner_sessions (token_hash TEXT PRIMARY KEY, expires_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS booking_push_devices (endpoint TEXT PRIMARY KEY, subscription TEXT NOT NULL, created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS booking_alert_outbox (booking_id TEXT PRIMARY KEY, attempts INTEGER NOT NULL DEFAULT 0, next_attempt_at INTEGER NOT NULL DEFAULT 0, completed_at TEXT);
    CREATE TRIGGER IF NOT EXISTS bookings_no_overlap_insert BEFORE INSERT ON bookings
    WHEN NEW.status='confirmed' AND EXISTS(SELECT 1 FROM bookings WHERE status='confirmed' AND starts_at < NEW.ends_at AND ends_at > NEW.starts_at)
    BEGIN SELECT RAISE(ABORT, 'session_overlap'); END;
    CREATE TRIGGER IF NOT EXISTS bookings_no_overlap_update BEFORE UPDATE ON bookings
    WHEN NEW.status='confirmed' AND EXISTS(SELECT 1 FROM bookings WHERE id!=NEW.id AND status='confirmed' AND starts_at < NEW.ends_at AND ends_at > NEW.starts_at)
    BEGIN SELECT RAISE(ABORT, 'session_overlap'); END;
  `);
  const columns = new Set(database.prepare('PRAGMA table_info(bookings)').all().map(column => column.name));
  if (!columns.has('receipt_email_at')) database.exec('ALTER TABLE bookings ADD COLUMN receipt_email_at TEXT');
  if (!columns.has('confirmation_email_at')) database.exec('ALTER TABLE bookings ADD COLUMN confirmation_email_at TEXT');
  database.exec('CREATE TABLE IF NOT EXISTS booking_email_workers (source TEXT PRIMARY KEY,checked_at TEXT NOT NULL,configured INTEGER NOT NULL,last_error TEXT)');
  if (!columns.has('email')) database.exec("ALTER TABLE bookings ADD COLUMN email TEXT NOT NULL DEFAULT ''");
  if (!columns.has('reminder_minutes')) database.exec('ALTER TABLE bookings ADD COLUMN reminder_minutes INTEGER NOT NULL DEFAULT 60');
  database.exec('CREATE TABLE IF NOT EXISTS booking_email_deliveries (key TEXT PRIMARY KEY, booking_id TEXT NOT NULL, attempts INTEGER NOT NULL DEFAULT 0, next_attempt_at INTEGER NOT NULL DEFAULT 0, sent_at TEXT, last_error TEXT, claim_id TEXT)');
  if (!columns.has('owner_note_version')) database.exec('ALTER TABLE bookings ADD COLUMN owner_note_version INTEGER NOT NULL DEFAULT 0');
  if (!columns.has('owner_note_read_version')) database.exec('ALTER TABLE bookings ADD COLUMN owner_note_read_version INTEGER NOT NULL DEFAULT 0');
  if (!columns.has('owner_note_updated_at')) database.exec('ALTER TABLE bookings ADD COLUMN owner_note_updated_at TEXT');
  database.prepare("UPDATE bookings SET owner_note_version=1,owner_note_updated_at=updated_at WHERE owner_note!='' AND owner_note_version=0").run();
  database.prepare('INSERT OR IGNORE INTO booking_runtime(id,project_id,app_url,updated_at) VALUES(1,NULL,?,?)').run(process.env.BOOKING_APP_URL || '', new Date().toISOString());
  database.prepare("INSERT OR IGNORE INTO booking_alert_outbox(booking_id) SELECT id FROM bookings WHERE status='pending'").run();
  return database;
}

const visitorHash = token => createHash('sha256').update(token).digest('hex');
const getRuntime = () => getDatabase().prepare('SELECT project_id,app_url,updated_at FROM booking_runtime WHERE id=1').get();
const listBookings = hash => hash
  ? getDatabase().prepare('SELECT * FROM bookings WHERE visitor_hash=? ORDER BY created_at DESC LIMIT 100').all(hash)
  : getDatabase().prepare('SELECT * FROM bookings ORDER BY created_at DESC LIMIT 200').all();
const findBooking = id => getDatabase().prepare('SELECT * FROM bookings WHERE id=?').get(id);

function createBooking(values) {
  const db = getDatabase(), now = new Date().toISOString();
  db.exec('BEGIN IMMEDIATE');
  try {
    if (values.guest_token) {
      const guest = require('./guest-store.cjs').protectGuestInTransaction(values.guest_token, values.password_hash);
      values = { ...values, visitor_hash: guest.owner_hash, name: guest.name };
    }
    const requestedEnd = new Date(Date.parse(values.requested_start) + 3600000).toISOString();
    if (overlappingBooking(values.requested_start, requestedEnd)) throw new Error('session_overlap');
    const recent = db.prepare('SELECT count(*) AS count FROM bookings WHERE visitor_hash=? AND created_at>=?').get(values.visitor_hash, new Date(Date.now() - 86400000).toISOString());
    if (recent.count >= 5) throw new Error('request_limit');
    const id = randomUUID();
    db.prepare('INSERT INTO bookings(id,visitor_hash,project_id,name,interests,requested_start,created_at,updated_at,email,reminder_minutes,receipt_email_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)').run(id, values.visitor_hash, values.project_id, values.name, values.interests, values.requested_start, now, now, values.email || '', values.reminder_minutes || 60, now);
    const saved = findBooking(id);
    db.prepare('INSERT INTO booking_alert_outbox(booking_id) VALUES(?)').run(id);
    db.exec('COMMIT');
    return saved;
  } catch (error) { db.exec('ROLLBACK'); throw error; }
}

function updateBooking(id, values) {
  const db = getDatabase(); db.exec('BEGIN IMMEDIATE');
  try {
    if (values.status === 'confirmed' && overlappingBooking(values.starts_at, values.ends_at, id)) throw new Error('session_overlap');
    const current = findBooking(id), now = new Date(Math.max(Date.now(), Date.parse(current?.updated_at || '') + 1 || 0)).toISOString();
    if (current && current.status === values.status && current.starts_at === values.starts_at && current.ends_at === values.ends_at && current.owner_note === values.owner_note) { db.exec('COMMIT'); return current; }
    const changed = current && current.owner_note !== values.owner_note;
    const row = db.prepare('UPDATE bookings SET status=?,starts_at=?,ends_at=?,owner_note=?,updated_at=?,owner_note_version=owner_note_version+?,owner_note_updated_at=?,confirmation_email_at=? WHERE id=? RETURNING *').get(values.status, values.starts_at, values.ends_at, values.owner_note, now, changed ? 1 : 0, changed ? (values.owner_note ? now : null) : current?.owner_note_updated_at || null, now, id);
    db.exec('COMMIT'); return row;
  } catch (error) { db.exec('ROLLBACK'); throw error; }
}

function busyWindows(start, end, excludedId = '') {
  return getDatabase().prepare("SELECT CASE WHEN status='confirmed' THEN starts_at ELSE requested_start END AS start,CASE WHEN status='confirmed' THEN ends_at ELSE strftime('%Y-%m-%dT%H:%M:%fZ',requested_start,'+1 hour') END AS end FROM bookings WHERE id!=? AND status IN ('pending','confirmed') AND (CASE WHEN status='confirmed' THEN starts_at ELSE requested_start END)<? AND (CASE WHEN status='confirmed' THEN ends_at ELSE strftime('%Y-%m-%dT%H:%M:%fZ',requested_start,'+1 hour') END)>?").all(excludedId, end, start);
}
function editVisitorBooking(id, hash, values) {
  const db = getDatabase(); db.exec('BEGIN IMMEDIATE');
  try {
    const current = findBooking(id);
    if (!current || current.visitor_hash !== hash) { db.exec('COMMIT'); return null; }
    const start = current.status === 'confirmed' ? current.starts_at : current.requested_start;
    if (current.status === 'cancelled' || current.status === 'confirmed' && Date.parse(start) <= Date.now()) throw new Error('session_not_editable');
    if (current.updated_at !== values.updated_at) throw new Error('session_changed');
    if (overlappingBooking(values.requested_start, new Date(Date.parse(values.requested_start) + 3600000).toISOString(), id)) throw new Error('session_overlap');
    const now = new Date(Math.max(Date.now(), Date.parse(current.updated_at) + 1)).toISOString();
    const row = db.prepare("UPDATE bookings SET requested_start=?,interests=?,status='pending',starts_at=NULL,ends_at=NULL,updated_at=?,email=?,reminder_minutes=?,receipt_email_at=? WHERE id=? RETURNING *").get(values.requested_start, values.interests, now, values.email ?? current.email, values.reminder_minutes ?? current.reminder_minutes, now, id);
    db.prepare('INSERT INTO booking_alert_outbox(booking_id) VALUES(?) ON CONFLICT(booking_id) DO UPDATE SET attempts=0,next_attempt_at=0,completed_at=NULL').run(id);
    db.exec('COMMIT'); return row;
  } catch (error) { db.exec('ROLLBACK'); throw error; }
}
function markOwnerNoteRead(id, hash, version) {
  return getDatabase().prepare("UPDATE bookings SET owner_note_read_version=owner_note_version WHERE id=? AND visitor_hash=? AND owner_note!='' AND owner_note_version=? RETURNING *").get(id, hash, version);
}
function overlappingBooking(start, end, excludedId = '') {
  return getDatabase().prepare("SELECT 1 FROM bookings WHERE id!=? AND status IN ('pending','confirmed') AND (CASE WHEN status='confirmed' THEN starts_at ELSE requested_start END)<? AND (CASE WHEN status='confirmed' THEN ends_at ELSE strftime('%Y-%m-%dT%H:%M:%fZ',requested_start,'+1 hour') END)>? LIMIT 1").get(excludedId, end, start);
}

function cancelBooking(id, hash) {
  return getDatabase().prepare("UPDATE bookings SET status='cancelled',updated_at=? WHERE id=? AND visitor_hash=? AND status!='cancelled' RETURNING *").get(new Date().toISOString(), id, hash);
}

function setRuntime(projectId, appUrl) {
  getDatabase().prepare('UPDATE booking_runtime SET project_id=?,app_url=?,updated_at=? WHERE id=1').run(projectId, appUrl, new Date().toISOString());
  return getRuntime();
}
function pauseRuntimeIf(projectId) {
  return getDatabase().prepare('UPDATE booking_runtime SET project_id=NULL,updated_at=? WHERE id=1 AND project_id=? RETURNING project_id,app_url,updated_at').get(new Date().toISOString(), projectId);
}

function takeLimit(key, maximum, windowMs) {
  const now = Date.now();
  const row = getDatabase().prepare('INSERT INTO booking_limits(key,count,expires_at) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET count=CASE WHEN expires_at<=? THEN 1 ELSE count+1 END,expires_at=CASE WHEN expires_at<=? THEN excluded.expires_at ELSE expires_at END RETURNING count').get(key, now + windowMs, now, now);
  getDatabase().prepare('DELETE FROM booking_limits WHERE expires_at<?').run(now);
  return row.count <= maximum;
}

function accessState(booking, runtime, now = Date.now()) {
  if (booking.status === 'cancelled') return 'cancelled';
  if (booking.status !== 'confirmed') return 'pending';
  const start = Date.parse(booking.starts_at), end = Date.parse(booking.ends_at);
  if (!Number.isFinite(start) || !Number.isFinite(end)) return 'pending';
  if (now >= end) return 'ended';
  if (now < start) return 'scheduled';
  if (runtime.project_id !== booking.project_id || !runtime.app_url) return 'waiting-for-app';
  return 'available';
}

function resolveAccess(token, bookingId, now = Date.now()) {
  if (!/^[A-Za-z0-9_-]{43}$/.test(token || '') || !/^[a-f0-9-]{36}$/.test(bookingId || '')) return null;
  const booking = findBooking(bookingId), runtime = getRuntime();
  if (!booking || booking.visitor_hash !== require('./guest-store.cjs').ownerHashForToken(token) || accessState(booking, runtime, now) !== 'available') return null;
  return { booking, runtime };
}

function closeDatabase() { if (database) database.close(); database = undefined; }
function saveOwnerSession(token, expiry) {
  getDatabase().prepare('DELETE FROM booking_owner_sessions WHERE expires_at<=?').run(Date.now());
  getDatabase().prepare('INSERT INTO booking_owner_sessions(token_hash,expires_at) VALUES(?,?)').run(visitorHash(token), expiry);
}
const hasOwnerSession = token => Boolean(getDatabase().prepare('SELECT 1 FROM booking_owner_sessions WHERE token_hash=? AND expires_at>?').get(visitorHash(token), Date.now()));
const revokeOwnerSession = token => { if (token) getDatabase().prepare('DELETE FROM booking_owner_sessions WHERE token_hash=?').run(visitorHash(token)); };
const pendingCount = () => getDatabase().prepare("SELECT count(*) AS count FROM bookings WHERE status='pending'").get().count;
function savePushDevice(subscription) {
  const count = getDatabase().prepare('SELECT count(*) AS count FROM booking_push_devices').get().count;
  const existing = getDatabase().prepare('SELECT 1 FROM booking_push_devices WHERE endpoint=?').get(subscription.endpoint);
  if (!existing && count >= 5) throw new Error('device_limit');
  getDatabase().prepare('INSERT INTO booking_push_devices(endpoint,subscription,created_at) VALUES(?,?,?) ON CONFLICT(endpoint) DO UPDATE SET subscription=excluded.subscription').run(subscription.endpoint, JSON.stringify(subscription), new Date().toISOString());
}
const listPushDevices = () => getDatabase().prepare('SELECT endpoint,subscription FROM booking_push_devices').all();
const removePushDevice = endpoint => getDatabase().prepare('DELETE FROM booking_push_devices WHERE endpoint=?').run(endpoint);
const dueOwnerAlerts = now => getDatabase().prepare('SELECT booking_id FROM booking_alert_outbox WHERE completed_at IS NULL AND attempts<5 AND next_attempt_at<=? ORDER BY rowid LIMIT 10').all(now);
const claimOwnerAlert = (id, now) => getDatabase().prepare('UPDATE booking_alert_outbox SET attempts=attempts+1,next_attempt_at=? WHERE booking_id=? AND completed_at IS NULL AND next_attempt_at<=? AND attempts<5 RETURNING attempts').get(now + 60000, id, now);
const finishOwnerAlert = (id, now) => getDatabase().prepare('UPDATE booking_alert_outbox SET completed_at=? WHERE booking_id=?').run(new Date(now).toISOString(), id);
const retryOwnerAlert = (id, when) => getDatabase().prepare('UPDATE booking_alert_outbox SET next_attempt_at=? WHERE booking_id=?').run(when, id);
module.exports = { getDatabase, visitorHash, getRuntime, listBookings, findBooking, createBooking, updateBooking, cancelBooking, editVisitorBooking, markOwnerNoteRead, setRuntime, pauseRuntimeIf, takeLimit, accessState, resolveAccess, closeDatabase, saveOwnerSession, hasOwnerSession, revokeOwnerSession, pendingCount, savePushDevice, listPushDevices, removePushDevice, busyWindows, overlappingBooking, dueOwnerAlerts, claimOwnerAlert, finishOwnerAlert, retryOwnerAlert };
