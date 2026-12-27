const path = require('node:path');
const fs = require('node:fs');
const { spawn } = require('node:child_process');
const root = path.resolve(__dirname, '..');
process.chdir(root);
require('@next/env').loadEnvConfig(root);
const { createGateway } = require('./shared-gateway.cjs');
const { startOwnerAlertWorker } = require('../lib/server/owner-alerts.cjs');
const { startEmailWorker } = require('../lib/server/booking-emails.cjs');
const development = process.argv.includes('--dev');
if (!development && !fs.existsSync(path.join(root, '.next/BUILD_ID'))) { console.error('Run npm run build before starting the production portfolio.'); process.exit(1); }
const server = createGateway({ appPorts: { Accom: 3001, LIVE: 3002, RVAS: 3003 } });
let child, closing = false, stopAlerts, stopEmails;
function close(code = 0) { if (closing) return; closing = true; stopAlerts?.(); stopEmails?.(); child?.kill(); server.close(); server.closeAllConnections(); setTimeout(() => process.exit(code), 250).unref(); }
server.on('error', error => { console.error(error.code === 'EADDRINUSE' ? 'Port 3000 is already in use. If this portfolio is running in another terminal, stop it with Ctrl+C before starting it again. The portfolio gateway uses 3000; test apps use 3001 (Accom), 3002 (LIVE) and 3003 (RVAS). No existing process was stopped.' : error.message); close(1); });
server.listen(3000, '127.0.0.1', () => {
  stopAlerts = startOwnerAlertWorker();
  stopEmails = startEmailWorker();
  console.log('Shared gateway: http://127.0.0.1:3000/portfolio');
  console.log('Keep ngrok pointing to port 3000. Local apps use ports 3001 (Accom), 3002 (LIVE) and 3003 (RVAS).');
  child = spawn(process.execPath, [path.join(root, 'node_modules/next/dist/bin/next'), development ? 'dev' : 'start', '--hostname', '127.0.0.1', '--port', '3012'], { cwd: root, stdio: 'inherit', windowsHide: true });
  child.on('error', error => { console.error(error.message); close(1); });
  child.on('exit', code => close(code || 0));
});
process.on('SIGINT', () => close()); process.on('SIGTERM', () => close());
