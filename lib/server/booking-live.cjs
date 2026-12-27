const { Client } = require('pg');
const { createHash } = require('node:crypto');
const store = require('./postgres-store.cjs');
const channelFor = schema => 'portfolio_live_' + createHash('sha256').update(schema).digest('hex').slice(0, 24);
const connections = globalThis[Symbol.for('virtual-cv.booking-live')] ||= new Map();

function connectionOptions() {
  const url = new URL(process.env.BOOKING_LIVE_DATABASE_URL || process.env.DATABASE_URL);
  // LISTEN needs a continuous session. Keep normal booking queries on the supplied pooled URL.
  if (url.hostname.endsWith('.neon.tech')) url.hostname = url.hostname.replace('-pooler.', '.');
  return { host: url.hostname, port: Number(url.port || 5432), database: decodeURIComponent(url.pathname.slice(1)), user: decodeURIComponent(url.username), password: decodeURIComponent(url.password), ssl: { rejectUnauthorized: true }, enableChannelBinding: true, connectionTimeoutMillis: 15000, keepAlive: true, application_name: 'portfolio-live-' + store.schema.slice(0, 48) };
}

async function subscribe(listener, disconnected) {
  await store.ready();
  const key = (process.env.BOOKING_LIVE_DATABASE_URL || process.env.DATABASE_URL) + '#' + store.schema;
  let entry = connections.get(key);
  if (!entry) {
    const client = new Client(connectionOptions());
    entry = { client, subscribers: new Set(), closed: false, ready: null };
    connections.set(key, entry);
    const current = entry;
    const failed = () => {
      if (current.closed) return;
      current.closed = true;
      if (connections.get(key) === current) connections.delete(key);
      for (const subscriber of [...current.subscribers]) subscriber.disconnected();
      current.subscribers.clear(); void client.end().catch(() => {});
    };
    client.on('error', failed); client.on('end', failed);
    client.on('notification', notification => {
      if (notification.channel !== channelFor(store.schema)) return;
      let change; try { change = JSON.parse(notification.payload); } catch { return; }
      if (!['booking', 'runtime'].includes(change.kind)) return;
      for (const subscriber of [...current.subscribers]) subscriber.listener(change);
    });
    current.ready = (async () => { await client.connect(); await client.query('LISTEN "' + channelFor(store.schema) + '"'); })();
    // Each subscriber observes this promise; also handle connection failure before subscription resumes.
    current.ready.catch(failed);
  }
  const subscriber = { listener, disconnected }; entry.subscribers.add(subscriber);
  const release = () => {
    entry.subscribers.delete(subscriber);
    if (!entry.subscribers.size && !entry.closed) {
      entry.closed = true;
      if (connections.get(key) === entry) connections.delete(key);
      void entry.client.end().catch(() => {});
    }
  };
  try { await entry.ready; if (entry.closed) throw new Error('Live connection closed.'); }
  catch (error) { release(); throw error; }
  return release;
}

module.exports = { subscribe, channelFor };
