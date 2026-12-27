const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { processStartIdentity, stopProcessTree } = require('../lib/server/local-project-launcher.cjs');

async function main() {
  const child = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)'], { detached: true, stdio: 'ignore', windowsHide: true });
  child.unref();
  try {
    let identity = null;
    for (let attempt = 0; attempt < 20 && !identity; attempt++) {
      identity = processStartIdentity(child.pid);
      if (!identity) await new Promise(resolve => setTimeout(resolve, 100));
    }
    assert.ok(identity, 'The managed process has a verifiable start identity');
    stopProcessTree(child.pid);
    const deadline = Date.now() + 5000;
    while (child.exitCode === null && child.signalCode === null && Date.now() < deadline) await new Promise(resolve => setTimeout(resolve, 100));
    assert.ok(child.exitCode !== null || child.signalCode !== null, 'The stop action terminated its own child process');
    console.log('PASS: a verified managed process can be stopped.');
  } finally {
    if (child.exitCode === null && child.signalCode === null) child.kill();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
