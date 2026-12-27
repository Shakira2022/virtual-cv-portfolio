const http = require('node:http');
const { getRuntime, resolveAccess } = require('../lib/server/booking-database.cjs');
const { isOwnerToken } = require('../lib/server/owner-session.cjs');
const PREFIX = '/portfolio';
const cookies = header => Object.fromEntries((header || '').split(';').map(value => { const index = value.indexOf('='); return index < 0 ? ['', ''] : [value.slice(0, index).trim(), value.slice(index + 1).trim()]; }));

function createGateway({ portfolioPort = 3012, appPort = 3001, appPorts = {}, rvasApiPort = 8080 } = {}) {
  if (![portfolioPort, appPort].every(port => Number.isInteger(port) && port > 0 && port <= 65535) || portfolioPort === appPort) throw new Error('Choose distinct, valid upstream ports.');
  const portfolioRequest = url => { const pathname = new URL(url, 'http://localhost').pathname; return pathname === PREFIX || pathname.startsWith(PREFIX + '/'); };
  const accessFor = async request => {
    const values = cookies(request.headers.cookie);
    if (await isOwnerToken(values.portfolio_owner)) {
      const running = await getRuntime();
      if (running?.project_id && running.app_url) return { projectId: running.project_id };
    }
    const access = await resolveAccess(values.portfolio_visitor, values.portfolio_test_session);
    return access ? { projectId: access.booking.project_id } : null;
  };
  const redirect = (request, response) => { const returning = cookies(request.headers.cookie).portfolio_test_session; response.writeHead(303, { Location: PREFIX + (returning ? '?panel=sessions' : ''), 'Cache-Control': 'no-store' }); response.end(); };
  const failed = response => { if (response.headersSent) return response.destroy(); response.writeHead(503, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }); response.end('<p>The selected application is not running yet. <a href="/portfolio?panel=sessions">Return to your test sessions</a>.</p>'); };
  const portFor = (isPortfolio, project, url) => {
    if (isPortfolio) return portfolioPort;
    if (project === 'RVAS' && new URL(url, 'http://localhost').pathname.startsWith('/api/')) return rvasApiPort;
    if (project && Object.hasOwn(appPorts, project)) return appPorts[project];
    return project === 'Accom' ? appPort : null;
  };
  const headersFor = (request, isPortfolio) => {
    const headers = { ...request.headers };
    if (!isPortfolio) {
      headers.cookie = Object.entries(cookies(headers.cookie)).filter(([name]) => !name.startsWith('portfolio_')).map(([name, value]) => name + '=' + value).join('; ');
    }
    return headers;
  };
  const server = http.createServer(async (request, response) => {
    try {
      const isPortfolio = portfolioRequest(request.url);
      const access = isPortfolio ? null : await accessFor(request);
      if (!isPortfolio && !access) {
        if (request.method === 'GET' && (request.url === '/' || request.headers.accept?.includes('text/html'))) return redirect(request, response);
        response.writeHead(403, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); return response.end(JSON.stringify({ error: 'Open an available booking from /portfolio.' }));
      }
      const port = portFor(isPortfolio, access?.projectId, request.url);
      if (!port) return failed(response);
      const upstream = http.request({ hostname: '127.0.0.1', port, path: request.url, method: request.method, headers: headersFor(request, isPortfolio) }, incoming => {
        const headers = { ...incoming.headers, 'cache-control': 'private, no-store' };
        if (!isPortfolio && headers['set-cookie']) headers['set-cookie'] = headers['set-cookie'].filter(value => !value.trim().startsWith('portfolio_'));
        response.writeHead(incoming.statusCode || 502, headers); incoming.pipe(response);
      });
      upstream.setTimeout(120000, () => upstream.destroy());
      upstream.on('error', () => failed(response));
      request.on('aborted', () => upstream.destroy());
      response.on('close', () => upstream.destroy());
      request.pipe(upstream);
    } catch { failed(response); }
  });
  const connections = new Set();
  server.on('connection', socket => { connections.add(socket); socket.once('close', () => connections.delete(socket)); });
  const closeHttpConnections = server.closeAllConnections.bind(server);
  server.closeAllConnections = () => { for (const socket of connections) socket.destroy(); closeHttpConnections(); };
  server.on('upgrade', async (request, socket, head) => {
    let isPortfolio, access;
    try { isPortfolio = portfolioRequest(request.url); access = isPortfolio ? null : await accessFor(request); }
    catch { socket.destroy(); return; }
    if (!isPortfolio && !access) { socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n'); return; }
    const port = portFor(isPortfolio, access?.projectId, request.url);
    if (!port) { socket.end('HTTP/1.1 503 Service Unavailable\r\nConnection: close\r\n\r\n'); return; }
    const upstream = http.request({ hostname: '127.0.0.1', port, path: request.url, headers: headersFor(request, isPortfolio) });
    upstream.on('upgrade', (response, remote, remoteHead) => {
      const lines = Object.entries(response.headers).flatMap(([name, value]) => (Array.isArray(value) ? value : [value]).map(item => name + ': ' + item));
      socket.write('HTTP/1.1 101 Switching Protocols\r\n' + lines.join('\r\n') + '\r\n\r\n');
      if (remoteHead.length) socket.write(remoteHead);
      if (head.length) remote.write(head);
      socket.pipe(remote).pipe(socket);
      let checking = false;
      const guard = !isPortfolio ? setInterval(async () => { if (checking) return; checking = true; try { if (!await accessFor(request)) { socket.destroy(); remote.destroy(); } } catch { socket.destroy(); remote.destroy(); } finally { checking = false; } }, 5000) : null;
      guard?.unref();
      const clean = () => { if (guard) clearInterval(guard); socket.destroy(); remote.destroy(); };
      socket.on('error', clean); remote.on('error', clean); socket.on('close', clean); remote.on('close', clean);
    });
    upstream.on('response', () => socket.destroy());
    upstream.on('error', () => socket.destroy());
    upstream.end();
  });
  return server;
}

module.exports = { createGateway };
