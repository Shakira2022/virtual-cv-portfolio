const path = require('node:path');
const root = path.resolve(__dirname, '..');
process.chdir(root);
require('@next/env').loadEnvConfig(root);
const { startEmailWorker } = require('../lib/server/booking-emails.cjs');
const { closeDatabase } = require('../lib/server/booking-database.cjs');
const stop = startEmailWorker();
const keepAlive = setInterval(() => {}, 60000);
async function close() { stop(); clearInterval(keepAlive); await closeDatabase(); process.exit(0); }
process.on('SIGINT', close); process.on('SIGTERM', close);
console.log('Booking email worker running. Keep this process open for scheduled delivery.');
