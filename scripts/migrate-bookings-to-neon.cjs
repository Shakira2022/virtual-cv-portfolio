const fs = require('node:fs'), path = require('node:path');
const { DatabaseSync, backup } = require('node:sqlite');
const root = path.resolve(__dirname, '..');
require('@next/env').loadEnvConfig(root);
const store = require('../lib/server/postgres-store.cjs');
const fields = {
  booking_guests: ['id','owner_hash','name','canonical_name','password_hash','created_at'],
  booking_guest_sessions: ['token_hash','guest_id','authenticated','expires_at'],
  booking_legacy_claims: ['owner_hash','guest_id'],
  bookings: ['id','visitor_hash','project_id','name','interests','requested_start','created_at','updated_at','status','starts_at','ends_at','owner_note','owner_note_version','owner_note_read_version','owner_note_updated_at','email','reminder_minutes','receipt_email_at','confirmation_email_at'],
  booking_runtime: ['id','project_id','app_url','updated_at'],
  booking_owner_sessions: ['token_hash','expires_at'],
  booking_push_devices: ['endpoint','subscription','created_at'],
  booking_alert_outbox: ['booking_id','attempts','next_attempt_at','completed_at'],
  booking_email_deliveries: ['key','booking_id','attempts','next_attempt_at','sent_at','last_error','claim_id'],
  booking_limits: ['key','count','expires_at'],
};
const key = 'desktop_sqlite_import_v1';
async function main() {
  const sourcePath = path.resolve(process.env.BOOKING_DATA_DIR || path.join(root, '.data'), 'bookings.sqlite');
  if (!fs.existsSync(sourcePath)) throw new Error('No local booking database exists to import.');
  await store.ready();
  if (await store.one(`SELECT 1 FROM ${store.table('booking_migrations')} WHERE key=$1`, [key])) { console.log('The local database was already imported. No cloud records were overwritten.'); return; }
  const snapshotDirectory = path.join(root, '.data', 'backups'); fs.mkdirSync(snapshotDirectory, { recursive: true });
  const snapshotPath = path.join(snapshotDirectory, 'before-neon-import-' + Date.now() + '.sqlite');
  const live = new DatabaseSync(sourcePath, { readOnly: true });
  try { await backup(live, snapshotPath); } finally { live.close(); }
  const snapshot = new DatabaseSync(snapshotPath, { readOnly: true }), records = {};
  try {
    const tables = new Set(snapshot.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(row => row.name));
    for (const name of Object.keys(fields)) records[name] = tables.has(name) ? snapshot.prepare('SELECT * FROM "' + name + '"').all() : [];
  } finally { snapshot.close(); }
  records.bookings = records.bookings.map(row => ({ ...row, email: row.email ?? '', reminder_minutes: row.reminder_minutes ?? 60, owner_note_version: row.owner_note_version ?? (row.owner_note ? 1 : 0), owner_note_read_version: row.owner_note_read_version ?? 0, owner_note_updated_at: row.owner_note_updated_at ?? (row.owner_note ? row.updated_at : null) }));
  const counts = Object.fromEntries(Object.entries(records).map(([name, rows]) => [name, rows.length]));
  await store.transaction(async client => {
    if (await store.one(`SELECT 1 FROM ${store.table('booking_migrations')} WHERE key=$1`, [key], client)) return;
    for (const name of Object.keys(fields).filter(name => name !== 'booking_runtime')) {
      const count = Number((await store.one(`SELECT count(*) AS count FROM ${store.table(name)}`, [], client)).count);
      if (count) throw new Error('The Neon application schema already has records. Import stopped without overwriting them.');
    }
    for (const [name, columns] of Object.entries(fields)) {
      for (const row of records[name]) {
        const names = [...columns], values = columns.map(column => row[column] ?? null);
        if (name === 'bookings') {
          const start = row.status === 'confirmed' ? row.starts_at : row.requested_start;
          const end = row.status === 'confirmed' ? row.ends_at : new Date(Date.parse(start) + 3600000).toISOString();
          names.push('held_start','held_end'); values.push(start,end);
        }
        const assignments = columns.filter(column => column !== 'id').map(column => '"' + column + '"=EXCLUDED."' + column + '"').join(',');
        await store.query(`INSERT INTO ${store.table(name)}(${names.map(column => '"' + column + '"').join(',')}) VALUES(${values.map((_, index) => '$' + (index + 1)).join(',')})${name === 'booking_runtime' ? ' ON CONFLICT(id) DO UPDATE SET ' + assignments : ''}`, values, client);
      }
    }
    for (const [name, columns] of Object.entries(fields)) {
      const rows = await store.query(`SELECT * FROM ${store.table(name)}`, [], client), primary = columns[0];
      if (name !== 'booking_runtime' && rows.length !== records[name].length) throw new Error('Imported row count verification failed for ' + name);
      for (const original of records[name]) {
        const row = rows.find(candidate => String(candidate[primary]) === String(original[primary]));
        if (!row || columns.some(column => String(row[column] ?? '') !== String(original[column] ?? ''))) throw new Error('Imported value verification failed for ' + name);
      }
    }
    await store.query(`INSERT INTO ${store.table('booking_migrations')}(key,completed_at,details) VALUES($1,$2,$3)`, [key, new Date().toISOString(), JSON.stringify(counts)], client);
  });
  const report = { migratedAt: new Date().toISOString(), destination: 'Neon PostgreSQL', schema: store.schema, sourceBackup: path.relative(root, snapshotPath).replaceAll('\\','/'), imported: counts, allImportedValuesVerified: true, existingCloudRecordsOverwritten: false, ownerCredentialsChanged: false };
  fs.mkdirSync(path.join(root, 'docs'), { recursive: true });
  fs.writeFileSync(path.join(root, 'docs', 'neon-migration-review.json'), JSON.stringify(report, null, 2) + '\n');
  console.log('Local records imported and verified: ' + JSON.stringify(counts));
  console.log('The local database and its private backup were retained.');
}
main().catch(error => { console.error('Migration stopped: ' + (error.code || error.message)); process.exitCode = 1; }).finally(async () => { await store.close(); });
