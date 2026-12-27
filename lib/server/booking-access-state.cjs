function accessState(booking, runtime, now = Date.now()) {
  if (booking.status === 'cancelled') return 'cancelled';
  if (booking.status !== 'confirmed') return 'pending';
  const start = Date.parse(booking.starts_at), end = Date.parse(booking.ends_at);
  if (!Number.isFinite(start) || !Number.isFinite(end)) return 'pending';
  if (now >= end) return 'ended';
  if (now < start) return 'scheduled';
  if (runtime.project_id !== booking.project_id || !runtime.app_url) return 'waiting-for-app';
  return 'available';
}
module.exports = { accessState };
