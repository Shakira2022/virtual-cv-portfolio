process.env.BOOKING_DB_DRIVER = 'sqlite';
const assert = require('node:assert/strict'), fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'portfolio-owner-alerts-'));
process.env.BOOKING_DATA_DIR = directory;
const keys = require('web-push').generateVAPIDKeys();
process.env.BOOKING_PUSH_PUBLIC_KEY = keys.publicKey; process.env.BOOKING_PUSH_PRIVATE_KEY = keys.privateKey;
const db = require('../lib/server/booking-database.cjs');
const { deliverOwnerAlerts, validPushEndpoint } = require('../lib/server/owner-alerts.cjs');
const subscription = { endpoint: 'https://fcm.googleapis.com/fcm/send/portfolio-unit', keys: { p256dh: 'B'.repeat(87), auth: 'C'.repeat(22) } };
const create = offset => db.createBooking({ visitor_hash: db.visitorHash('owner-alert-fixture'), project_id: 'LIVE', name: 'Notification test visitor', interests: 'Explore the application flow', requested_start: new Date(Date.now() + 86400000 + offset).toISOString() });

async function main() {
  assert.equal(validPushEndpoint('https://localhost/private'), false);
  assert.equal(validPushEndpoint('https://fcm.googleapis.com.attacker.test/send'), false);
  assert.equal(validPushEndpoint('http://fcm.googleapis.com/send'), false);
  assert.equal(validPushEndpoint(subscription.endpoint), true);
  const first = create(0), deliveries = [];
  const send = async (device, payload, options) => { deliveries.push({ device, data: JSON.parse(payload) }); assert.equal(options.vapidDetails.publicKey, keys.publicKey); };
  await deliverOwnerAlerts({ send }); assert.equal(deliveries.length, 0, 'No device means no external send');
  db.savePushDevice(subscription); db.closeDatabase();
  assert.equal(db.listPushDevices().length, 1, 'Subscription survives restart');
  await deliverOwnerAlerts({ send });
  assert.equal(deliveries.length, 1); assert.ok(deliveries[0].data.title.includes('LIVE')); assert.ok(deliveries[0].data.body.includes('Notification test visitor')); assert.equal(deliveries[0].data.url, '/portfolio?panel=sessions&owner=1');
  await deliverOwnerAlerts({ send }); assert.equal(deliveries.length, 1, 'Delivered jobs are not sent again');
  const retry = create(2 * 3600000);
  await deliverOwnerAlerts({ send: async () => { throw Object.assign(new Error('temporary'), { statusCode: 503 }); } });
  const queued = db.getDatabase().prepare('SELECT * FROM booking_alert_outbox WHERE booking_id=?').get(retry.id);
  assert.equal(queued.completed_at, null); assert.equal(queued.attempts, 1); assert.ok(queued.next_attempt_at > Date.now());
  await deliverOwnerAlerts({ now: Date.now() + 120000, send: async () => { throw Object.assign(new Error('gone'), { statusCode: 410 }); } });
  assert.equal(db.listPushDevices().length, 0, 'Expired devices are removed');
  db.savePushDevice(subscription);
  const cancelled = create(4 * 3600000); db.cancelBooking(cancelled.id, cancelled.visitor_hash);
  const before = deliveries.length; await deliverOwnerAlerts({ send }); assert.equal(deliveries.length, before, 'Cancelled requests do not produce alerts');
  assert.equal(db.pendingCount(), 2);
  console.log('PASS: owner alert queue, restart persistence, delivery payload, no duplicate sends, retry scheduling, expired-device removal, cancellation, and endpoint validation. No external notifications were sent.');
}
main().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => { db.closeDatabase(); const target = path.resolve(directory); assert.ok(target.startsWith(path.resolve(os.tmpdir()) + path.sep) && path.basename(target).startsWith('portfolio-owner-alerts-')); fs.rmSync(target, { recursive: true, force: true }); });
