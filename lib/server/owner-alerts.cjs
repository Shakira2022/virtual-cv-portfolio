const { listPushDevices, removePushDevice, findBooking, dueOwnerAlerts, claimOwnerAlert, finishOwnerAlert, retryOwnerAlert } = require('./booking-database.cjs');

function validPushEndpoint(value) {
  try {
    const url = new URL(value);
    const domains = ['fcm.googleapis.com', 'push.services.mozilla.com', 'notify.windows.com', 'wns.windows.com', 'push.apple.com'];
    return url.protocol === 'https:' && (!url.port || url.port === '443') && !url.username && !url.password && !url.hash && domains.some(domain => url.hostname === domain || url.hostname.endsWith('.' + domain));
  } catch { return false; }
}
const configured = () => Boolean(process.env.BOOKING_PUSH_PUBLIC_KEY && process.env.BOOKING_PUSH_PRIVATE_KEY);

async function deliverOwnerAlerts({ send = (...args) => require('web-push').sendNotification(...args), now = Date.now() } = {}) {
  if (!configured()) return;
  const devices = await listPushDevices();
  if (!devices.length) return;
  const alerts = await dueOwnerAlerts(now);
  for (const alert of alerts) {
    const claim = await claimOwnerAlert(alert.booking_id, now);
    if (!claim) continue;
    const booking = await findBooking(alert.booking_id);
    if (!booking || booking.status !== 'pending') { await finishOwnerAlert(alert.booking_id, now); continue; }
    const when = new Intl.DateTimeFormat('en-ZA', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Johannesburg' }).format(new Date(booking.requested_start));
    const payload = JSON.stringify({ title: 'New test request · ' + booking.project_id, body: booking.name + ' requested ' + when + ' SAST. Open to review and confirm.', tag: 'test-request-' + booking.id, url: '/portfolio?panel=sessions&owner=1' });
    let retry = false;
    await Promise.all(devices.map(async device => {
      if (!validPushEndpoint(device.endpoint)) { await removePushDevice(device.endpoint); return; }
      try { await send(JSON.parse(device.subscription), payload, { vapidDetails: { subject: 'mailto:mabundamuhle46@gmail.com', publicKey: process.env.BOOKING_PUSH_PUBLIC_KEY, privateKey: process.env.BOOKING_PUSH_PRIVATE_KEY }, TTL: 86400, urgency: 'high', timeout: 8000 }); }
      catch (error) { if ([404, 410].includes(error.statusCode)) await removePushDevice(device.endpoint); else retry = true; }
    }));
    if (retry) await retryOwnerAlert(alert.booking_id, now + Math.min(300000, 60000 * claim.attempts));
    else await finishOwnerAlert(alert.booking_id, now);
  }
}

function startOwnerAlertWorker() {
  let busy = false;
  const tick = async () => { if (busy) return; busy = true; try { await deliverOwnerAlerts(); } catch { console.error('Owner alert delivery will retry.'); } finally { busy = false; } };
  const timer = setInterval(tick, 5000); timer.unref(); void tick();
  return () => clearInterval(timer);
}
module.exports = { configured, validPushEndpoint, deliverOwnerAlerts, startOwnerAlertWorker };
