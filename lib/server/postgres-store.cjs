const { Pool } = require('pg');
const cacheKey = Symbol.for('virtual-cv.postgres-pools');
const cache = globalThis[cacheKey] ||= new Map();
const schema = process.env.BOOKING_DB_SCHEMA || 'portfolio';
if (!/^[a-z_][a-z0-9_]{0,62}$/.test(schema)) throw new Error('Invalid booking database schema.');
const table = name => { if (!/^[a-z_]+$/.test(name)) throw new Error('Invalid booking table.'); return '"' + schema + '"."' + name + '"'; };
function state() {
  const connection = process.env.DATABASE_URL;
  if (!connection) throw new Error('DATABASE_URL is required.');
  const key = connection + '#' + schema;
  if (!cache.has(key)) {
    const url = new URL(connection);
    if (!['postgres:', 'postgresql:'].includes(url.protocol)) throw new Error('Use a PostgreSQL connection URL.');
    const pool = new Pool({ host: url.hostname, port: Number(url.port || 5432), database: decodeURIComponent(url.pathname.slice(1)), user: decodeURIComponent(url.username), password: decodeURIComponent(url.password), ssl: { rejectUnauthorized: true }, enableChannelBinding: true, max: 2, connectionTimeoutMillis: 15000, idleTimeoutMillis: 10000, application_name: 'virtual-cv-portfolio' });
    pool.on('error', () => console.error('A booking database connection will reconnect on the next request.'));
    if (process.env.VERCEL) require('@vercel/functions').attachDatabasePool(pool);
    cache.set(key, { pool, ready: null });
  }
  return { key, ...cache.get(key) };
}
const normalize = row => Object.fromEntries(Object.entries(row).map(([key, value]) => [key, value instanceof Date ? value.toISOString() : value]));
async function ready() {
  const entry = state(), current = cache.get(entry.key);
  if (current.version !== 4) { current.ready = null; current.version = 4; }
  if (!current.ready) current.ready = initialize(entry.pool).catch(error => { current.ready = null; throw error; });
  await current.ready;
}
async function initialize(pool) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(hashtext($1),1)', [schema]);
    await client.query('CREATE SCHEMA IF NOT EXISTS "' + schema + '"');
    await client.query(`
      CREATE TABLE IF NOT EXISTS ${table('bookings')} (
        id TEXT PRIMARY KEY, visitor_hash TEXT NOT NULL, project_id TEXT NOT NULL,
        name TEXT NOT NULL, interests TEXT NOT NULL, requested_start TIMESTAMPTZ NOT NULL,
        created_at TIMESTAMPTZ NOT NULL, updated_at TIMESTAMPTZ NOT NULL,
        status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','confirmed','cancelled')),
        starts_at TIMESTAMPTZ, ends_at TIMESTAMPTZ, owner_note TEXT NOT NULL DEFAULT '',
        owner_note_version INTEGER NOT NULL DEFAULT 0, owner_note_read_version INTEGER NOT NULL DEFAULT 0,
        owner_note_updated_at TIMESTAMPTZ, held_start TIMESTAMPTZ NOT NULL, held_end TIMESTAMPTZ NOT NULL,
        CHECK(held_start < held_end),
        CHECK(status != 'confirmed' OR (starts_at IS NOT NULL AND ends_at IS NOT NULL AND starts_at < ends_at)),
        CHECK(status != 'pending' OR (held_start=requested_start AND held_end=requested_start + INTERVAL '1 hour')),
        CHECK(status != 'confirmed' OR (held_start=starts_at AND held_end=ends_at)),
        CONSTRAINT bookings_no_overlap EXCLUDE USING gist (tstzrange(held_start,held_end,'[)') WITH &&) WHERE (status IN ('pending','confirmed'))
      );
      CREATE INDEX IF NOT EXISTS bookings_visitor ON ${table('bookings')}(visitor_hash,created_at);
      CREATE UNIQUE INDEX IF NOT EXISTS bookings_request ON ${table('bookings')}(visitor_hash,project_id,requested_start) WHERE status!='cancelled';
      CREATE TABLE IF NOT EXISTS ${table('booking_runtime')}(id INTEGER PRIMARY KEY CHECK(id=1),project_id TEXT,app_url TEXT NOT NULL,updated_at TIMESTAMPTZ NOT NULL);
      CREATE TABLE IF NOT EXISTS ${table('booking_limits')}(key TEXT PRIMARY KEY,count INTEGER NOT NULL,expires_at BIGINT NOT NULL);
      CREATE TABLE IF NOT EXISTS ${table('booking_owner_sessions')}(token_hash TEXT PRIMARY KEY,expires_at BIGINT NOT NULL);
      CREATE TABLE IF NOT EXISTS ${table('booking_push_devices')}(endpoint TEXT PRIMARY KEY,subscription TEXT NOT NULL,created_at TIMESTAMPTZ NOT NULL);
      CREATE TABLE IF NOT EXISTS ${table('booking_alert_outbox')}(booking_id TEXT PRIMARY KEY,attempts INTEGER NOT NULL DEFAULT 0,next_attempt_at BIGINT NOT NULL DEFAULT 0,completed_at TIMESTAMPTZ);
      CREATE TABLE IF NOT EXISTS ${table('booking_guests')}(id TEXT PRIMARY KEY,owner_hash TEXT NOT NULL UNIQUE,name TEXT NOT NULL,canonical_name TEXT NOT NULL,password_hash TEXT,created_at TIMESTAMPTZ NOT NULL);
      CREATE UNIQUE INDEX IF NOT EXISTS booking_guest_names ON ${table('booking_guests')}(canonical_name) WHERE password_hash IS NOT NULL;
      CREATE TABLE IF NOT EXISTS ${table('booking_guest_sessions')}(token_hash TEXT PRIMARY KEY,guest_id TEXT NOT NULL,authenticated INTEGER NOT NULL DEFAULT 0,expires_at BIGINT NOT NULL);
      CREATE INDEX IF NOT EXISTS booking_guest_session_guest ON ${table('booking_guest_sessions')}(guest_id);
      CREATE TABLE IF NOT EXISTS ${table('booking_legacy_claims')}(owner_hash TEXT PRIMARY KEY,guest_id TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS ${table('booking_migrations')}(key TEXT PRIMARY KEY,completed_at TIMESTAMPTZ NOT NULL,details TEXT NOT NULL);
    `);
    await client.query(`
      ALTER TABLE ${table('bookings')} ADD COLUMN IF NOT EXISTS email TEXT NOT NULL DEFAULT '';
      ALTER TABLE ${table('bookings')} ADD COLUMN IF NOT EXISTS reminder_minutes INTEGER NOT NULL DEFAULT 60;
      ALTER TABLE ${table('bookings')} ADD COLUMN IF NOT EXISTS receipt_email_at TIMESTAMPTZ;
      ALTER TABLE ${table('bookings')} ADD COLUMN IF NOT EXISTS confirmation_email_at TIMESTAMPTZ;
      CREATE TABLE IF NOT EXISTS ${table('booking_email_workers')} (source TEXT PRIMARY KEY,checked_at TEXT NOT NULL,configured INTEGER NOT NULL,last_error TEXT);
      CREATE TABLE IF NOT EXISTS ${table('booking_email_deliveries')} (
        key TEXT PRIMARY KEY, booking_id TEXT NOT NULL, attempts INTEGER NOT NULL DEFAULT 0,
        next_attempt_at BIGINT NOT NULL DEFAULT 0, sent_at TEXT, last_error TEXT, claim_id TEXT
      );
    `);
    const liveMigration = 'realtime_notifications_v1';
    if (!(await client.query(`SELECT 1 FROM ${table('booking_migrations')} WHERE key=$1`, [liveMigration])).rowCount) {
      const { createHash } = require('node:crypto');
      const channel = 'portfolio_live_' + createHash('sha256').update(schema).digest('hex').slice(0, 24);
      await client.query(`
        CREATE OR REPLACE FUNCTION "${schema}".booking_publish_change() RETURNS trigger LANGUAGE plpgsql AS $$
        DECLARE owner_hash TEXT;
        BEGIN
          IF TG_OP='UPDATE' AND OLD IS NOT DISTINCT FROM NEW THEN RETURN NULL; END IF;
          IF TG_TABLE_NAME='bookings' THEN
            IF TG_OP='DELETE' THEN owner_hash := OLD.visitor_hash; ELSE owner_hash := NEW.visitor_hash; END IF;
            PERFORM pg_notify(TG_ARGV[0],json_build_object('kind','booking','ownerHash',owner_hash)::text);
          ELSE
            PERFORM pg_notify(TG_ARGV[0],'{"kind":"runtime"}');
          END IF;
          RETURN NULL;
        END;
        $$;
        CREATE TRIGGER bookings_publish_change AFTER INSERT OR UPDATE OR DELETE ON ${table('bookings')} FOR EACH ROW EXECUTE FUNCTION "${schema}".booking_publish_change('${channel}');
        CREATE TRIGGER runtime_publish_change AFTER INSERT OR UPDATE OR DELETE ON ${table('booking_runtime')} FOR EACH ROW EXECUTE FUNCTION "${schema}".booking_publish_change('${channel}');
      `);
      await client.query(`INSERT INTO ${table('booking_migrations')}(key,completed_at,details) VALUES($1,$2,$3)`, [liveMigration, new Date().toISOString(), 'Transactional live booking and running-app signals.']);
    }
    await client.query(`INSERT INTO ${table('booking_runtime')}(id,project_id,app_url,updated_at) VALUES(1,NULL,$1,$2) ON CONFLICT(id) DO NOTHING`, [process.env.BOOKING_APP_URL || '', new Date().toISOString()]);
    await client.query('COMMIT');
  } catch (error) { await client.query('ROLLBACK').catch(() => {}); throw error; }
  finally { client.release(); }
}
async function query(sql, values = [], client) {
  if (!client) await ready();
  const result = await (client || state().pool).query(sql, values);
  return result.rows.map(normalize);
}
async function one(sql, values = [], client) { return (await query(sql, values, client))[0]; }
async function transaction(work) {
  await ready(); const client = await state().pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(hashtext($1),2)', [schema]);
    const result = await work(client); await client.query('COMMIT'); return result;
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    if (error.code === '23P01') throw new Error('session_overlap');
    if (error.code === '23505' && error.constraint === 'booking_guest_names') throw new Error('guest_name_taken');
    throw error;
  } finally { client.release(); }
}
async function close() { const entry = state(); cache.delete(entry.key); await entry.pool.end(); }
module.exports = { ready, query, one, transaction, close, table, schema, getPool: () => state().pool };
