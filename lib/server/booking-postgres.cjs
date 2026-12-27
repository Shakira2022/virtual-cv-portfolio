const { createHash, randomUUID } = require('node:crypto');
const store = require('./postgres-store.cjs');
const { query, one, transaction, table } = store;
const { accessState } = require('./booking-access-state.cjs');
const visitorHash = token => createHash('sha256').update(token).digest('hex');
const getRuntime = () => one(`SELECT project_id,app_url,updated_at FROM ${table('booking_runtime')} WHERE id=1`);
const listBookings = hash => hash
  ? query(`SELECT * FROM ${table('bookings')} WHERE visitor_hash=$1 ORDER BY created_at DESC LIMIT 100`, [hash])
  : query(`SELECT * FROM ${table('bookings')} ORDER BY created_at DESC LIMIT 200`);
const findBooking = (id, client) => one(`SELECT * FROM ${table('bookings')} WHERE id=$1`, [id], client);
const overlappingBooking = (start, end, excludedId = '', client) => one(`SELECT 1 FROM ${table('bookings')} WHERE id!=$3 AND status IN ('pending','confirmed') AND held_start<$2::timestamptz AND held_end>$1::timestamptz LIMIT 1`, [start, end, excludedId], client);
const queueAlert = (id, client) => query(`INSERT INTO ${table('booking_alert_outbox')}(booking_id) VALUES($1) ON CONFLICT(booking_id) DO UPDATE SET attempts=0,next_attempt_at=0,completed_at=NULL`, [id], client);
async function createBooking(values) {
  return transaction(async client => {
    if (values.guest_token) {
      const guest = await require('./guest-postgres.cjs').protectGuestInTransaction(values.guest_token, values.password_hash, client);
      values = { ...values, visitor_hash: guest.owner_hash, name: guest.name };
    }
    const end = new Date(Date.parse(values.requested_start) + 3600000).toISOString();
    if (await overlappingBooking(values.requested_start, end, '', client)) throw new Error('session_overlap');
    const recent = await one(`SELECT count(*) AS count FROM ${table('bookings')} WHERE visitor_hash=$1 AND created_at>=$2`, [values.visitor_hash, new Date(Date.now() - 86400000).toISOString()], client);
    if (Number(recent.count) >= 5) throw new Error('request_limit');
    const id = randomUUID(), now = new Date().toISOString();
    const row = await one(`INSERT INTO ${table('bookings')}(id,visitor_hash,project_id,name,interests,requested_start,created_at,updated_at,held_start,held_end,email,reminder_minutes,receipt_email_at) VALUES($1,$2,$3,$4,$5,$6,$7,$7,$6,$8,$9,$10,$7) RETURNING *`, [id, values.visitor_hash, values.project_id, values.name, values.interests, values.requested_start, now, end, values.email || '', values.reminder_minutes || 60], client);
    await queueAlert(id, client); return row;
  });
}
async function updateBooking(id, values) {
  return transaction(async client => {
    const current = await findBooking(id, client); if (!current) return undefined;
    if (values.status === 'confirmed' && await overlappingBooking(values.starts_at, values.ends_at, id, client)) throw new Error('session_overlap');
    if (current.status === values.status && current.starts_at === values.starts_at && current.ends_at === values.ends_at && current.owner_note === values.owner_note) return current;
    const now = new Date(Math.max(Date.now(), Date.parse(current.updated_at) + 1)).toISOString(), changed = current.owner_note !== values.owner_note;
    return one(`UPDATE ${table('bookings')} SET status=$2,starts_at=$3,ends_at=$4,owner_note=$5,updated_at=$6,owner_note_version=owner_note_version+$7,owner_note_updated_at=$8,held_start=$9,held_end=$10,confirmation_email_at=$6 WHERE id=$1 RETURNING *`, [id, values.status, values.starts_at, values.ends_at, values.owner_note, now, changed ? 1 : 0, changed ? (values.owner_note ? now : null) : current.owner_note_updated_at, values.status === 'confirmed' ? values.starts_at : current.held_start, values.status === 'confirmed' ? values.ends_at : current.held_end], client);
  });
}
function busyWindows(start, end, excludedId = '') {
  return query(`SELECT held_start AS start,held_end AS "end" FROM ${table('bookings')} WHERE id!=$3 AND status IN ('pending','confirmed') AND held_start<$2::timestamptz AND held_end>$1::timestamptz`, [start, end, excludedId]);
}
async function editVisitorBooking(id, hash, values) {
  return transaction(async client => {
    const current = await findBooking(id, client);
    if (!current || current.visitor_hash !== hash) return null;
    if (current.status === 'cancelled' || current.status === 'confirmed' && Date.parse(current.starts_at) <= Date.now()) throw new Error('session_not_editable');
    if (current.updated_at !== values.updated_at) throw new Error('session_changed');
    const end = new Date(Date.parse(values.requested_start) + 3600000).toISOString();
    if (await overlappingBooking(values.requested_start, end, id, client)) throw new Error('session_overlap');
    const now = new Date(Math.max(Date.now(), Date.parse(current.updated_at) + 1)).toISOString();
    const row = await one(`UPDATE ${table('bookings')} SET requested_start=$2,interests=$3,status='pending',starts_at=NULL,ends_at=NULL,updated_at=$4,held_start=$2,held_end=$5,email=$6,reminder_minutes=$7,receipt_email_at=$4 WHERE id=$1 RETURNING *`, [id, values.requested_start, values.interests, now, end, values.email ?? current.email, values.reminder_minutes ?? current.reminder_minutes], client);
    await queueAlert(id, client); return row;
  });
}
const markOwnerNoteRead = (id, hash, version) => one(`UPDATE ${table('bookings')} SET owner_note_read_version=owner_note_version WHERE id=$1 AND visitor_hash=$2 AND owner_note!='' AND owner_note_version=$3 RETURNING *`, [id, hash, version]);
const cancelBooking = (id, hash) => transaction(client => one(`UPDATE ${table('bookings')} SET status='cancelled',updated_at=$3 WHERE id=$1 AND visitor_hash=$2 AND status!='cancelled' RETURNING *`, [id, hash, new Date().toISOString()], client));
async function setRuntime(projectId, appUrl) {
  return transaction(client => one(`UPDATE ${table('booking_runtime')} SET project_id=$1,app_url=$2,updated_at=$3 WHERE id=1 RETURNING project_id,app_url,updated_at`, [projectId, appUrl, new Date().toISOString()], client));
}
async function pauseRuntimeIf(projectId) {
  return one(`UPDATE ${table('booking_runtime')} SET project_id=NULL,updated_at=$2 WHERE id=1 AND project_id=$1 RETURNING project_id,app_url,updated_at`, [projectId, new Date().toISOString()]);
}
async function takeLimit(key, maximum, windowMs) {
  const now = Date.now();
  const row = await one(`INSERT INTO ${table('booking_limits')} AS limits(key,count,expires_at) VALUES($1,1,$2) ON CONFLICT(key) DO UPDATE SET count=CASE WHEN limits.expires_at<=$3 THEN 1 ELSE limits.count+1 END,expires_at=CASE WHEN limits.expires_at<=$3 THEN EXCLUDED.expires_at ELSE limits.expires_at END RETURNING count`, [key, now + windowMs, now]);
  await query(`DELETE FROM ${table('booking_limits')} WHERE expires_at<$1`, [now]); return row.count <= maximum;
}
async function resolveAccess(token, bookingId, now) {
  if (!/^[A-Za-z0-9_-]{43}$/.test(token || '') || !/^[a-f0-9-]{36}$/.test(bookingId || '')) return null;
  const [booking, runtime, hash] = await Promise.all([findBooking(bookingId), getRuntime(), require('./guest-postgres.cjs').ownerHashForToken(token)]);
  if (!booking || booking.visitor_hash !== hash || accessState(booking, runtime, now ?? Date.now()) !== 'available') return null;
  return { booking, runtime };
}
async function saveOwnerSession(token, expiry) {
  await query(`DELETE FROM ${table('booking_owner_sessions')} WHERE expires_at<=$1`, [Date.now()]);
  await query(`INSERT INTO ${table('booking_owner_sessions')}(token_hash,expires_at) VALUES($1,$2)`, [visitorHash(token), expiry]);
}
const hasOwnerSession = async token => Boolean(await one(`SELECT 1 FROM ${table('booking_owner_sessions')} WHERE token_hash=$1 AND expires_at>$2`, [visitorHash(token), Date.now()]));
const revokeOwnerSession = token => token ? query(`DELETE FROM ${table('booking_owner_sessions')} WHERE token_hash=$1`, [visitorHash(token)]) : Promise.resolve();
const pendingCount = async () => Number((await one(`SELECT count(*) AS count FROM ${table('bookings')} WHERE status='pending'`)).count);
async function savePushDevice(subscription) {
  await transaction(async client => {
    const count = await one(`SELECT count(*) AS count FROM ${table('booking_push_devices')}`, [], client), existing = await one(`SELECT 1 FROM ${table('booking_push_devices')} WHERE endpoint=$1`, [subscription.endpoint], client);
    if (!existing && Number(count.count) >= 5) throw new Error('device_limit');
    await query(`INSERT INTO ${table('booking_push_devices')}(endpoint,subscription,created_at) VALUES($1,$2,$3) ON CONFLICT(endpoint) DO UPDATE SET subscription=EXCLUDED.subscription`, [subscription.endpoint, JSON.stringify(subscription), new Date().toISOString()], client);
  });
}
const listPushDevices = () => query(`SELECT endpoint,subscription FROM ${table('booking_push_devices')}`);
const removePushDevice = endpoint => query(`DELETE FROM ${table('booking_push_devices')} WHERE endpoint=$1`, [endpoint]);
const dueOwnerAlerts = now => query(`SELECT booking_id FROM ${table('booking_alert_outbox')} WHERE completed_at IS NULL AND attempts<5 AND next_attempt_at<=$1 ORDER BY next_attempt_at,booking_id LIMIT 10`, [now]);
const claimOwnerAlert = (id, now) => one(`UPDATE ${table('booking_alert_outbox')} SET attempts=attempts+1,next_attempt_at=$2 WHERE booking_id=$1 AND completed_at IS NULL AND next_attempt_at<=$3 AND attempts<5 RETURNING attempts`, [id, now + 60000, now]);
const finishOwnerAlert = (id, now) => query(`UPDATE ${table('booking_alert_outbox')} SET completed_at=$2 WHERE booking_id=$1`, [id, new Date(now).toISOString()]);
const retryOwnerAlert = (id, when) => query(`UPDATE ${table('booking_alert_outbox')} SET next_attempt_at=$2 WHERE booking_id=$1`, [id, when]);
module.exports = { getDatabase: async () => { await store.ready(); return store.getPool(); }, visitorHash, getRuntime, listBookings, findBooking, createBooking, updateBooking, cancelBooking, editVisitorBooking, markOwnerNoteRead, setRuntime, pauseRuntimeIf, takeLimit, accessState, resolveAccess, closeDatabase: store.close, saveOwnerSession, hasOwnerSession, revokeOwnerSession, pendingCount, savePushDevice, listPushDevices, removePushDevice, busyWindows, overlappingBooking, dueOwnerAlerts, claimOwnerAlert, finishOwnerAlert, retryOwnerAlert };
