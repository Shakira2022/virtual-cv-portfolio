const fs = require('node:fs');
const path = require('node:path');
const net = require('node:net');
const { randomUUID } = require('node:crypto');
const { spawn, spawnSync } = require('node:child_process');

const portfolioRoot = path.resolve(__dirname, '../..');
const registryFile = path.join(portfolioRoot, '.data', 'managed-projects.json');
const jobs = globalThis[Symbol.for('virtual-cv.local-project-jobs')] ||= new Map();
const stopJobs = globalThis[Symbol.for('virtual-cv.local-project-stop-jobs')] ||= new Map();
const managedChildren = globalThis[Symbol.for('virtual-cv.local-project-children')] ||= new Map();
const projects = {
  Accom: { directory: () => process.env.BOOKING_ACCOM_DIR || 'C:/Users/mabun/Desktop/accom-app', port: 3001 },
  LIVE: { directory: () => process.env.BOOKING_LIVE_DIR || 'C:/Users/mabun/Documents/Projects/LIVE-5', port: 3002 },
  RVAS: { directory: () => process.env.BOOKING_RVAS_DIR || 'C:/Users/mabun/Documents/Projects/RVAS', port: 3003 },
};
const hostKeys = new Set(['PATH', 'PATHEXT', 'SYSTEMROOT', 'WINDIR', 'TEMP', 'TMP', 'TMPDIR', 'USERPROFILE', 'APPDATA', 'LOCALAPPDATA', 'HOME', 'HOMEDRIVE', 'HOMEPATH', 'COMSPEC', 'PROGRAMFILES', 'PROGRAMFILES(X86)', 'PROGRAMDATA', 'DOCKER_HOST', 'DOCKER_CONTEXT', 'DOCKER_CERT_PATH', 'DOCKER_TLS_VERIFY', 'HTTP_PROXY', 'HTTPS_PROXY', 'NO_PROXY']);
function projectEnv(overrides = {}) {
  return { ...Object.fromEntries(Object.entries(process.env).filter(([key]) => hostKeys.has(key.toUpperCase()))), ...overrides };
}
function spawnLogged(projectId, command, args, options) {
  fs.mkdirSync(path.dirname(registryFile), { recursive: true });
  const log = fs.openSync(path.join(portfolioRoot, '.data', 'start-' + projectId.toLowerCase() + '.log'), 'a', 0o600);
  try { return spawn(command, args, { ...options, stdio: ['ignore', log, log], windowsHide: true, shell: false }); }
  finally { fs.closeSync(log); }
}

function publicOrigin() {
  const address = process.env.BOOKING_PUBLIC_URL || process.env.BOOKING_APP_URL;
  if (!address) throw new Error('Set BOOKING_PUBLIC_URL to the shared ngrok address.');
  const url = new URL(address);
  if (url.username || url.password || (url.protocol !== 'https:' && !(process.env.NODE_ENV !== 'production' && url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname)))) throw new Error('Use an HTTPS ngrok address.');
  return url.origin;
}
function readRegistry() {
  try { return JSON.parse(fs.readFileSync(registryFile, 'utf8')); } catch { return {}; }
}
function saveRegistry(registry) {
  fs.mkdirSync(path.dirname(registryFile), { recursive: true });
  const temporary = registryFile + '.' + process.pid + '.' + randomUUID() + '.tmp';
  fs.writeFileSync(temporary, JSON.stringify(registry), { mode: 0o600 });
  fs.renameSync(temporary, registryFile);
}
function livePid(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try { process.kill(pid, 0); return true; } catch { return false; }
}
function processStartIdentity(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return null;
  const windows = process.platform === 'win32';
  const command = windows ? 'powershell.exe' : 'ps';
  const args = windows
    ? ['-NoProfile', '-NonInteractive', '-Command', `$entry = Get-Process -Id ${pid} -ErrorAction SilentlyContinue; if ($entry) { $entry.StartTime.ToUniversalTime().Ticks }`]
    : ['-p', String(pid), '-o', 'lstart='];
  const result = spawnSync(command, args, { encoding: 'utf8', windowsHide: true, timeout: 7000 });
  return result.status === 0 ? result.stdout.trim() || null : null;
}
function removeRegistryEntry(projectId, record) {
  const registry = readRegistry();
  if (registry[projectId]?.pid !== record.pid || registry[projectId]?.startedAt !== record.startedAt) return;
  delete registry[projectId];
  saveRegistry(registry);
}
function stopProcessTree(pid) {
  if (process.platform === 'win32') {
    const result = spawnSync('taskkill.exe', ['/PID', String(pid), '/T', '/F'], { encoding: 'utf8', windowsHide: true, timeout: 15000 });
    if (result.status !== 0 && livePid(pid)) throw new Error('Could not stop the project process. Its public access is paused.');
  } else {
    try { process.kill(-pid, 'SIGTERM'); } catch (error) { if (livePid(pid)) throw error; }
  }
}
function listeningPid(port) {
  if (process.platform !== 'win32') return null;
  const result = spawnSync('netstat.exe', ['-ano', '-p', 'TCP'], { encoding: 'utf8', windowsHide: true, timeout: 7000 });
  if (result.status !== 0) return null;
  const pids = new Set(result.stdout.split(/\r?\n/).map(line => line.trim().split(/\s+/))
    .filter(parts => parts[0] === 'TCP' && parts[1]?.endsWith(':' + port) && parts[3] === 'LISTENING' && /^\d+$/.test(parts[4] || ''))
    .map(parts => Number(parts[4])));
  return pids.size === 1 ? [...pids][0] : null;
}
function identifyExternalWebProcess(projectId, directory, port) {
  const pid = listeningPid(port);
  if (!pid) return null;
  const result = spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', `(Get-CimInstance Win32_Process -Filter 'ProcessId=${pid}' -ErrorAction SilentlyContinue).CommandLine`], { encoding: 'utf8', windowsHide: true, timeout: 7000 });
  const commandLine = result.status === 0 ? result.stdout.replace(/\//g, '\\').toLowerCase() : '';
  const webDirectory = projectId === 'RVAS' ? path.join(path.resolve(directory), 'app', 'web') : path.resolve(directory);
  if (!commandLine.includes(webDirectory.toLowerCase() + '\\') || !commandLine.includes('\\next\\')) return null;
  const startedAt = processStartIdentity(pid);
  return startedAt ? { pid, startedAt } : null;
}
async function waitForWebPortToClose(port) {
  const deadline = Date.now() + 5000;
  while (await portOpen(port) && Date.now() < deadline) await new Promise(resolve => setTimeout(resolve, 250));
  if (await portOpen(port)) throw new Error('The project process stopped, but its web port is still in use. Public access is paused.');
}
function portOpen(port) {
  return new Promise(resolve => {
    const socket = net.connect({ host: '127.0.0.1', port });
    socket.setTimeout(1200);
    socket.once('connect', () => { socket.destroy(); resolve(true); });
    socket.once('error', () => { socket.destroy(); resolve(false); });
    socket.once('timeout', () => { socket.destroy(); resolve(false); });
  });
}
async function webReady(port) {
  try {
    const response = await fetch('http://127.0.0.1:' + port + '/', { redirect: 'manual', signal: AbortSignal.timeout(5000) });
    return response.status < 500;
  } catch { return false; }
}
function run(projectId, command, args, cwd, timeoutMs, env) {
  return new Promise((resolve, reject) => {
    const child = spawnLogged(projectId, command, args, { cwd, env: env || projectEnv() });
    const timer = setTimeout(() => { child.kill(); reject(new Error('Dependencies took too long to start. Check Docker Desktop.')); }, timeoutMs);
    child.once('error', () => { clearTimeout(timer); reject(new Error('Could not start dependencies. Check Docker Desktop.')); });
    child.once('exit', code => { clearTimeout(timer); code === 0 ? resolve() : reject(new Error('Dependencies could not start. Check Docker Desktop and the project logs.')); });
  });
}
async function startDependencies(projectId, directory) {
  if (projectId === 'Accom') {
    const env = projectEnv({ CORE_SERVICE_URL: 'http://host.docker.internal:3001', NEXT_PUBLIC_APP_URL: publicOrigin() });
    await run(projectId, process.execPath, [path.join(directory, 'scripts', 'domain-services.cjs'), 'up'], directory, 360000, env);
  }
  if (projectId === 'RVAS') {
    const override = path.join(portfolioRoot, '.data', 'rvas-compose.override.yaml');
    fs.mkdirSync(path.dirname(override), { recursive: true });
    fs.writeFileSync(override, 'services:\n  user-service:\n    environment:\n      APP_URL: ' + JSON.stringify(publicOrigin()) + '\n', { mode: 0o600 });
    await run(projectId, 'docker', ['compose', '-f', path.join(directory, 'docker-compose.yml'), '-f', override, 'up', '--build', '-d', 'gateway', 'soc-service'], directory, 600000);
  }
}
async function waitForWeb(projectId, port, child, startup) {
  const until = Date.now() + 300000;
  while (Date.now() < until) {
    if (startup.error) throw new Error('Could not launch the project web server.');
    if (child.exitCode !== null || child.signalCode !== null) throw new Error('The project stopped during startup. Check .data/start-' + projectId.toLowerCase() + '.log.');
    if (await webReady(port)) return;
    await new Promise(resolve => setTimeout(resolve, 1500));
  }
  throw new Error('The project did not respond in time. Check its local services.');
}
async function startProject(projectId) {
  if (!Object.hasOwn(projects, projectId)) throw new Error('This project does not have a local launcher.');
  if (process.env.VERCEL) throw new Error('Project startup works when this portfolio runs on your laptop.');
  if (stopJobs.has(projectId)) throw new Error(projectId + ' is still stopping. Try again in a moment.');
  if (jobs.has(projectId)) return jobs.get(projectId);
  const job = (async () => {
    const appUrl = publicOrigin();
    const config = projects[projectId], directory = path.resolve(config.directory());
    if (!fs.existsSync(directory)) throw new Error('The ' + projectId + ' project folder was not found on this laptop.');
    const webDirectory = projectId === 'RVAS' ? path.join(directory, 'app', 'web') : directory;
    const nextBin = path.join(webDirectory, 'node_modules', 'next', 'dist', 'bin', 'next');
    if (!fs.existsSync(nextBin)) throw new Error('Install dependencies in ' + projectId + ' before starting it.');
    const registry = readRegistry(), known = registry[projectId];
    const knownChild = managedChildren.get(projectId);
    const knownProcess = known?.port === config.port && known.directory === directory && livePid(known.pid)
      && (known.startedAt ? processStartIdentity(known.pid) === known.startedAt : knownChild?.pid === known.pid && knownChild.exitCode === null && knownChild.signalCode === null);
    if (await portOpen(config.port)) {
      if (!knownProcess || !await webReady(config.port)) throw new Error('Port ' + config.port + ' is occupied by another process. Stop that process before starting ' + projectId + '.');
      return { projectId, port: config.port, appUrl, alreadyRunning: true };
    }
    if (knownProcess) {
      const until = Date.now() + 60000;
      while (Date.now() < until && livePid(known.pid)) {
        if (await webReady(config.port)) return { projectId, port: config.port, appUrl, alreadyRunning: true };
        await new Promise(resolve => setTimeout(resolve, 1500));
      }
      if (livePid(known.pid)) throw new Error(projectId + ' is still starting. Check .data/start-' + projectId.toLowerCase() + '.log.');
    }
    await startDependencies(projectId, directory);
    const env = projectEnv();
    if (projectId === 'RVAS') env.NEXT_PUBLIC_API_URL = appUrl;
    if (projectId === 'Accom') env.NEXT_PUBLIC_APP_URL = appUrl;
    const command = projectId === 'LIVE' ? path.join(directory, 'scripts', 'dev-with-ollama.cjs') : nextBin;
    const args = projectId === 'LIVE' ? [command, '--hostname', '127.0.0.1', '--port', String(config.port)] : [command, 'dev', '--hostname', '127.0.0.1', '--port', String(config.port)];
    const child = spawnLogged(projectId, process.execPath, args, { cwd: webDirectory, env, detached: true });
    const startup = { error: null };
    child.once('error', error => { startup.error = error; });
    child.unref();
    managedChildren.set(projectId, child);
    const record = { directory, port: config.port, pid: child.pid, startedAt: processStartIdentity(child.pid) };
    saveRegistry({ ...readRegistry(), [projectId]: record });
    await waitForWeb(projectId, config.port, child, startup);
    if (!record.startedAt) {
      record.startedAt = processStartIdentity(child.pid);
      saveRegistry({ ...readRegistry(), [projectId]: record });
    }
    return { projectId, port: config.port, appUrl, alreadyRunning: false };
  })();
  jobs.set(projectId, job);
  try { return await job; } finally { jobs.delete(projectId); }
}
async function stopProject(projectId, pauseAccess) {
  if (process.env.VERCEL) throw new Error('Stop local projects from the portfolio running on your laptop.');
  if (jobs.has(projectId)) throw new Error(projectId + ' is still starting. Wait until it is ready before stopping it.');
  if (stopJobs.has(projectId)) return stopJobs.get(projectId);
  const action = (async () => {
    if (!await pauseAccess()) throw new Error('The running project changed. Refresh and try again.');
    if (!Object.hasOwn(projects, projectId)) return { stopped: false };
    const config = projects[projectId], record = readRegistry()[projectId];
    const directory = path.resolve(config.directory());
    if (!record || record.port !== config.port || record.directory !== directory) {
      const external = identifyExternalWebProcess(projectId, directory, config.port);
      if (!external || listeningPid(config.port) !== external.pid || processStartIdentity(external.pid) !== external.startedAt) return { stopped: !await portOpen(config.port) };
      stopProcessTree(external.pid);
      await waitForWebPortToClose(config.port);
      return { stopped: true };
    }
    const ownedChild = managedChildren.get(projectId);
    const ownedNow = ownedChild?.pid === record.pid && ownedChild.exitCode === null && ownedChild.signalCode === null;
    const actualStart = processStartIdentity(record.pid);
    if (!actualStart && !ownedNow) {
      removeRegistryEntry(projectId, record);
      managedChildren.delete(projectId);
      return { stopped: !await portOpen(config.port) };
    }
    if (actualStart && (record.startedAt ? actualStart !== record.startedAt : !ownedNow)) {
      removeRegistryEntry(projectId, record);
      return { stopped: false };
    }
    stopProcessTree(record.pid);
    const deadline = Date.now() + 10000;
    while (livePid(record.pid) && Date.now() < deadline) await new Promise(resolve => setTimeout(resolve, 250));
    if (livePid(record.pid)) throw new Error('The project did not stop. Its public access is paused.');
    removeRegistryEntry(projectId, record);
    managedChildren.delete(projectId);
    await waitForWebPortToClose(config.port);
    return { stopped: true };
  })();
  stopJobs.set(projectId, action);
  try { return await action; } finally { stopJobs.delete(projectId); }
}
module.exports = { startProject, stopProject, publicOrigin, projects, processStartIdentity, stopProcessTree, identifyExternalWebProcess };
