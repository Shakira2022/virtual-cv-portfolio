const { createHash } = require('node:crypto');
const db = require('./booking-database.cjs');
const deliveryStore = require('./booking-email-store.cjs');
const escapeHtml = value => String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
const formatDate = value => new Intl.DateTimeFormat('en-ZA', { dateStyle: 'full', timeStyle: 'short', timeZone: 'Africa/Johannesburg' }).format(new Date(value)) + ' SAST';
function publicUrl() {
  const url = new URL(process.env.BOOKING_PUBLIC_URL || process.env.BOOKING_APP_URL || '');
  if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) throw new Error('invalid_public_url');
  if (url.protocol !== 'https:' && !['localhost','127.0.0.1'].includes(url.hostname)) throw new Error('public_url_requires_https');
  return url.origin;
}
function mailConfigured() { return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_APP_PASSWORD && process.env.SMTP_FROM && (process.env.BOOKING_PUBLIC_URL || process.env.BOOKING_APP_URL)); }
function createTransport() {
  const secure = process.env.SMTP_SECURE === 'true';
  return require('nodemailer').createTransport({
    host: process.env.SMTP_HOST, port: Number(process.env.SMTP_PORT || (secure ? 465 : 587)), secure,
    requireTLS: !secure, auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_APP_PASSWORD },
    tls: { rejectUnauthorized: true }, connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 20000,
    disableFileAccess: true, disableUrlAccess: true,
  });
}
function eventFor(booking, now, kindHint) {
  if (!booking.email) return null;
  if (kindHint === 'receipt' || kindHint === 'confirmation') {
    const receipt = kindHint === 'receipt';
    const expected = receipt ? booking.receipt_email_at : booking.confirmation_email_at;
    const valid = booking.status === (receipt ? 'pending' : 'confirmed') && expected && expected === booking.updated_at && Date.parse(receipt ? booking.requested_start : booking.ends_at) > now;
    if (!valid) return null;
    const key = createHash('sha256').update(JSON.stringify([booking.id, booking.email, kindHint, expected])).digest('hex');
    return { kind: kindHint, key };
  }
  if (kindHint === 'ready') {
    const start = Date.parse(booking.starts_at), end = Date.parse(booking.ends_at);
    if (booking.status !== 'confirmed' || !Number.isFinite(start) || now < start || now >= end) return null;
    const key = createHash('sha256').update(JSON.stringify([booking.id, booking.starts_at, booking.email, 'ready'])).digest('hex');
    return { kind: 'ready', key };
  }
  if (booking.status !== 'confirmed' || !booking.email || ![30,60].includes(booking.reminder_minutes)) return null;
  const start = Date.parse(booking.starts_at), end = Date.parse(booking.ends_at);
  if (!Number.isFinite(start) || !Number.isFinite(end) || now >= end) return null;
  const kind = now >= start ? 'start' : now >= start - booking.reminder_minutes * 60000 ? 'reminder' : null;
  if (!kind) return null;
  // A new time or email gets its own delivery record; owner replies do not resend mail.
  const key = createHash('sha256').update(JSON.stringify([booking.id, booking.starts_at, booking.email, booking.reminder_minutes, kind])).digest('hex');
  return { kind, key };
}
function messageFor(booking, event, now, running) {
  const base = publicUrl(), sessionUrl = base + '/portfolio?panel=sessions';
  const minutes = Math.max(1, Math.ceil((Date.parse(booking.starts_at) - now) / 60000));
  const receipt = event.kind === 'receipt', confirmation = event.kind === 'confirmation';
  const atStart = event.kind === 'start' || event.kind === 'ready' || confirmation && now >= Date.parse(booking.starts_at);
  const ready = db.accessState(booking, running, now) === 'available';
  const title = receipt ? `Your ${booking.project_id} test request was received` : confirmation ? `Your ${booking.project_id} test session is confirmed` : event.kind === 'ready' ? `Your ${booking.project_id} project is ready to open` : atStart ? `Your ${booking.project_id} test session starts now` : `Your ${booking.project_id} test session starts in ${minutes} minutes`;
  const details = receipt ? 'Your request is saved and is waiting for Muhle to confirm the time. This is your requested time, not a confirmed appointment. We will email you again when it is confirmed.' : confirmation && !atStart ? `Muhle has confirmed the time below. We will remind you ${booking.reminder_minutes} minutes before the session and email your project link at the start.` : atStart
    ? ready ? 'Your booked project is ready. Use the button below to open it for your session.' : 'Your confirmed session time has arrived. Use the button below to check access. The project will open once Muhle marks it as running.'
    : `Your project test session is coming up. Please look out for another email at the start with your project link.`;
  const href = atStart ? `${base}/portfolio/api/bookings/${encodeURIComponent(booking.id)}/open?from=email` : sessionUrl;
  const label = atStart ? 'Open project' : 'View my session';
  const date = formatDate(receipt ? booking.requested_start : booking.starts_at);
  const signIn = 'If you open this on another browser or device, sign in with your guest name and password, then open your session. Access is available only during your confirmed time while the correct project is running.';
  const mail = {
    from: { name: 'Muhle Mabunda | Project sessions', address: process.env.SMTP_FROM }, to: { address: booking.email },
    subject: title, messageId: `<${event.key}@${new URL(base).hostname}>`,
    text: `Hi ${booking.name},\n\n${title}\n${date}\n\n${details}${confirmation && booking.owner_note ? '\n\nMessage from Muhle: ' + booking.owner_note : ''}\n\n${label}: ${href}\n\n${signIn}\n\nManage or cancel your booking: ${sessionUrl}\nMuhle Mabunda`,
    html: `<!doctype html><html><body style="margin:0;background:#101314;color:#eceeeb;font-family:Arial,sans-serif"><table role="presentation" width="100%"><tr><td align="center" style="padding:36px 20px"><table role="presentation" width="560" style="max-width:100%;width:100%"><tr><td><p style="color:#b6d4c5">Muhle Mabunda · Project sessions</p><h1 style="font-size:26px;line-height:1.3">${escapeHtml(title)}</h1><p>Hi ${escapeHtml(booking.name)},</p><p style="font-weight:bold">${escapeHtml(date)}</p><p style="line-height:1.7">${escapeHtml(details)}</p>${confirmation && booking.owner_note ? `<blockquote style="margin:20px 0;padding-left:16px;border-left:2px solid #b6d4c5;white-space:pre-wrap">${escapeHtml(booking.owner_note)}</blockquote>` : ""}<p style="margin:30px 0"><a href="${escapeHtml(href)}" style="display:inline-block;padding:15px 24px;border-radius:5px;background:#b6d4c5;color:#101314;text-decoration:none;font-weight:bold">${label}</a></p><p style="font-size:14px;line-height:1.7;color:#bec4c4">${signIn}</p><p><a href="${escapeHtml(sessionUrl)}" style="color:#b6d4c5">Manage or cancel your booking</a></p></td></tr></table></td></tr></table></body></html>`,
  };
  if (atStart) {
    mail.text += '\nShared ngrok project link: ' + href;
    mail.html = mail.html.replace('</body>', '<p style="max-width:560px;margin:0 auto 30px;padding:0 20px;font-size:13px;line-height:1.7;color:#bec4c4">Direct ngrok link: <a style="color:#b6d4c5;overflow-wrap:anywhere" href="' + escapeHtml(href) + '">' + escapeHtml(href) + '</a></p></body>');
  }
  return mail;
}
async function deliverBookingEmails({ now = Date.now(), sendMail, store = deliveryStore, database = db, maxMessages = 10, bookingId = '' } = {}) {
  if (!sendMail && !mailConfigured()) return { sent: 0, failed: 0, configured: false };
  publicUrl();
  const transport = sendMail ? null : createTransport();
  const send = sendMail || (message => transport.sendMail(message));
  let sent = 0, failed = 0, processed = 0;
  try {
    for (const candidate of await store.candidates(now)) {
      if (bookingId && candidate.id !== bookingId) continue;
      const event = eventFor(candidate, now, candidate.email_kind);
      if (!event) continue;
      const lease = await store.claim(event.key, candidate.id, now);
      if (!lease) continue;
      if (++processed > maxMessages) { await store.retry(event.key, lease.claim_id, now, 'batch_limit'); break; }
      try {
        // Reload after claiming so cancellation/rescheduling invalidates pending work.
        const current = await database.findBooking(candidate.id);
        if (!current || eventFor(current, now, candidate.email_kind)?.key !== event.key) { await store.retry(event.key, lease.claim_id, Number.MAX_SAFE_INTEGER, 'superseded'); continue; }
        const running = await database.getRuntime();
        if (event.kind === 'ready') {
          const startedAt = Date.parse(current.starts_at), runtimeAt = Date.parse(running.updated_at);
          const startEvent = eventFor(current, now);
          const confirmationEvent = eventFor(current, now, 'confirmation');
          const notices = await Promise.all([
            startEvent?.kind === 'start' ? store.sentAt(startEvent.key) : null,
            confirmationEvent ? store.sentAt(confirmationEvent.key) : null,
          ]);
          const previouslyWaiting = notices.some(value => {
            const sentAt = Date.parse(value);
            return Number.isFinite(sentAt) && sentAt >= startedAt && sentAt < runtimeAt;
          });
          if (database.accessState(current, running, now) !== 'available' || !previouslyWaiting) {
            await store.retry(event.key, lease.claim_id, Number.MAX_SAFE_INTEGER, 'superseded'); continue;
          }
        }
        const result = await send(messageFor(current, event, now, running));
        if (result?.rejected?.length || result?.accepted && !result.accepted.length) throw new Error('recipient_rejected');
        await store.finish(event.key, lease.claim_id, now); sent++;
        // A confirmation sent within the reminder window already supplies that notice.
        // Mark the concurrent timed event so the visitor does not receive two at once.
        if (event.kind === 'confirmation') {
          const timed = eventFor(current, now);
          if (timed) {
            const combined = await store.claim(timed.key, current.id, now);
            if (combined) await store.retry(timed.key, combined.claim_id, Number.MAX_SAFE_INTEGER, 'included_in_confirmation');
          }
        }
      } catch (error) {
        failed++;
        const code = /^[A-Z_]{2,40}$/.test(error.code || '') ? error.code : 'delivery_failed';
        await store.retry(event.key, lease.claim_id, now + Math.min(15 * 60000, 30000 * 2 ** Math.min(lease.attempts, 5)), code);
      }
    }
    return { sent, failed, configured: true };
  } finally { transport?.close(); }
}
function startEmailWorker() {
  let stopped = false, timer;
  const tick = async () => {
    try { const result = await runWorkerTick('local'); if (result.failed) console.error('Some booking emails remain queued for retry. See Email delivery in the owner workspace.'); }
    catch { console.error('Booking email worker will retry. Check database and email configuration.'); }
    if (!stopped) { timer = setTimeout(tick, 15000); timer.unref?.(); }
  };
  if (!mailConfigured()) console.warn('Booking reminder emails need SMTP and public website settings.');
  void tick();
  return () => { stopped = true; clearTimeout(timer); };
}
async function runWorkerTick(source = 'scheduler', options = {}) {
  try {
    const result = await deliverBookingEmails(options);
    await deliveryStore.recordWorker(source, result.configured, !result.configured ? 'configuration_missing' : result.failed ? 'delivery_failed' : null);
    return result;
  } catch (error) {
    await deliveryStore.recordWorker(source, mailConfigured(), 'worker_failed').catch(() => {});
    throw error;
  }
}
async function sendTestEmail() {
  if (!mailConfigured()) throw new Error('configuration_missing');
  const transport = createTransport();
  try {
    const result = await transport.sendMail({
      from: { name: 'Muhle Mabunda | Project sessions', address: process.env.SMTP_FROM },
      to: { address: process.env.SMTP_FROM },
      subject: 'Portfolio email delivery check',
      text: `Your portfolio can send email using its configured SMTP account. New booking requests receive a receipt, followed by confirmation and scheduled reminders.\n\nOwner workspace: ${publicUrl()}/portfolio/admin/bookings`,
      html: `<div style="font-family:Arial,sans-serif;line-height:1.7"><h2>Your portfolio email is connected</h2><p>This is a delivery check from your portfolio using its configured SMTP account.</p><p>Visitors receive a booking receipt, confirmation, a reminder and their project link.</p><a style="display:inline-block;padding:12px 22px;background:#b6d4c5;color:#14201a;text-decoration:none;border-radius:5px" href="${escapeHtml(publicUrl())}/portfolio/admin/bookings">Open owner workspace</a></div>`,
    });
    if (result.rejected?.length || !result.accepted?.length) throw new Error('recipient_rejected');
    return { accepted: true };
  } finally { transport.close(); }
}
module.exports = { deliverBookingEmails, startEmailWorker, runWorkerTick, sendTestEmail, mailConfigured, createTransport, eventFor, messageFor };
