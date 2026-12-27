const { randomUUID } = require('node:crypto');
const { usesPostgres } = require('./storage-config.cjs');
const db = require('./booking-database.cjs');
const pg = usesPostgres() ? require('./postgres-store.cjs') : null;
const deliveries = () => pg ? pg.table('booking_email_deliveries') : 'booking_email_deliveries';
async function candidates(now) {
  const start = new Date(now + 3600000).toISOString(), end = new Date(now).toISOString();
  const table = pg ? pg.table('bookings') : 'bookings';
  const sql = `SELECT *, 'receipt' AS email_kind FROM ${table} WHERE email!='' AND status='pending' AND receipt_email_at=updated_at AND requested_start>=${pg ? '$2' : '?'}
    UNION ALL SELECT *, 'confirmation' AS email_kind FROM ${table} WHERE email!='' AND status='confirmed' AND confirmation_email_at=updated_at AND ends_at>${pg ? '$2' : '?'}
    UNION ALL SELECT *, 'timed' AS email_kind FROM ${table} WHERE status='confirmed' AND email!='' AND starts_at<=${pg ? '$1' : '?'} AND ends_at>${pg ? '$2' : '?'}
    UNION ALL SELECT bookings.*, 'ready' AS email_kind FROM ${table} bookings JOIN ${pg ? pg.table('booking_runtime') : 'booking_runtime'} running ON running.id=1
      WHERE bookings.status='confirmed' AND bookings.email!='' AND bookings.starts_at<=${pg ? '$2' : '?'} AND bookings.ends_at>${pg ? '$2' : '?'}
      AND running.project_id=bookings.project_id AND running.app_url!='' AND running.updated_at>bookings.starts_at
    ORDER BY email_kind,created_at`;
  if (pg) return pg.query(sql, [start, end]);
  return db.getDatabase().prepare(sql).all(end, end, start, end, end, end);
}
async function claim(key, bookingId, now) {
  const token = randomUUID(), lease = now + 120000;
  if (pg) return pg.one(`INSERT INTO ${deliveries()} AS delivery(key,booking_id,attempts,next_attempt_at,claim_id) VALUES($1,$2,1,$3,$4)
    ON CONFLICT(key) DO UPDATE SET attempts=delivery.attempts+1,next_attempt_at=$3,claim_id=$4
    WHERE delivery.sent_at IS NULL AND delivery.next_attempt_at<=$5 RETURNING *`, [key, bookingId, lease, token, now]);
  return db.getDatabase().prepare(`INSERT INTO ${deliveries()}(key,booking_id,attempts,next_attempt_at,claim_id) VALUES(?,?,1,?,?)
    ON CONFLICT(key) DO UPDATE SET attempts=attempts+1,next_attempt_at=excluded.next_attempt_at,claim_id=excluded.claim_id
    WHERE sent_at IS NULL AND next_attempt_at<=? RETURNING *`).get(key, bookingId, lease, token, now);
}
async function finish(key, token, now) {
  if (pg) return pg.query(`UPDATE ${deliveries()} SET sent_at=$3,last_error=NULL WHERE key=$1 AND claim_id=$2`, [key, token, new Date(now).toISOString()]);
  db.getDatabase().prepare(`UPDATE ${deliveries()} SET sent_at=?,last_error=NULL WHERE key=? AND claim_id=?`).run(new Date(now).toISOString(), key, token);
}
async function sentAt(key) {
  if (pg) return (await pg.one(`SELECT sent_at FROM ${deliveries()} WHERE key=$1`, [key]))?.sent_at || null;
  return db.getDatabase().prepare(`SELECT sent_at FROM ${deliveries()} WHERE key=?`).get(key)?.sent_at || null;
}
async function retry(key, token, when, code) {
  if (pg) return pg.query(`UPDATE ${deliveries()} SET next_attempt_at=$3,last_error=$4 WHERE key=$1 AND claim_id=$2`, [key, token, when, code]);
  db.getDatabase().prepare(`UPDATE ${deliveries()} SET next_attempt_at=?,last_error=? WHERE key=? AND claim_id=?`).run(when, code, key, token);
}
async function recordWorker(source, configured, error = null) {
  const at = new Date().toISOString();
  if (pg) return pg.query(`INSERT INTO ${pg.table('booking_email_workers')}(source,checked_at,configured,last_error) VALUES($1,$2,$3,$4) ON CONFLICT(source) DO UPDATE SET checked_at=EXCLUDED.checked_at,configured=EXCLUDED.configured,last_error=EXCLUDED.last_error`, [source, at, configured ? 1 : 0, error]);
  db.getDatabase().prepare('INSERT INTO booking_email_workers(source,checked_at,configured,last_error) VALUES(?,?,?,?) ON CONFLICT(source) DO UPDATE SET checked_at=excluded.checked_at,configured=excluded.configured,last_error=excluded.last_error').run(source, at, configured ? 1 : 0, error);
}
async function health() {
  const worker = pg
    ? await pg.one(`SELECT * FROM ${pg.table('booking_email_workers')} ORDER BY checked_at DESC LIMIT 1`)
    : db.getDatabase().prepare('SELECT * FROM booking_email_workers ORDER BY checked_at DESC LIMIT 1').get();
  const totals = pg
    ? await pg.one(`SELECT count(*) AS sent FROM ${deliveries()} WHERE sent_at IS NOT NULL AND last_error IS NULL`)
    : db.getDatabase().prepare(`SELECT count(*) AS sent FROM ${deliveries()} WHERE sent_at IS NOT NULL AND last_error IS NULL`).get();
  return { lastCheckedAt: worker?.checked_at || null, active: Boolean(worker && Date.now() - Date.parse(worker.checked_at) < 90000), lastError: worker?.last_error || null, sentCount: Number(totals.sent) };
}
module.exports = { candidates, claim, finish, sentAt, retry, recordWorker, health };
