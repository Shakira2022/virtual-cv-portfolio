const OPEN_MINUTES = 9 * 60, LAST_START_MINUTES = 18 * 60, STEP_MINUTES = 1, DURATION_MINUTES = 60;
function parseDay(date, now = Date.now()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('Choose a valid date.');
  const start = Date.parse(`${date}T00:00:00+02:00`);
  if (!Number.isFinite(start) || new Date(start + 7200000).toISOString().slice(0, 10) !== date || start > now + 120 * 86400000 || start < now - 86400000) throw new Error('Choose a date within the next 120 days.');
  return start;
}
function requestedStart(date, time, now = Date.now()) {
  const start = parseDay(date, now);
  if (!/^\d{2}:[0-5]\d$/.test(time)) throw new Error('Choose a start time between 09:00 and 18:00 SAST.');
  const [hour, minute] = time.split(':').map(Number), minutes = hour * 60 + minute;
  if (minutes < OPEN_MINUTES || minutes > LAST_START_MINUTES) throw new Error('Choose a start time between 09:00 and 18:00 SAST.');
  const timestamp = start + minutes * 60000;
  if (timestamp <= now || timestamp > now + 120 * 86400000) throw new Error('Choose a future time within the next 120 days. Times use Johannesburg (SAST).');
  return new Date(timestamp).toISOString();
}
function availableSlots(start, windows, now = Date.now()) {
  return Array.from({ length: (LAST_START_MINUTES - OPEN_MINUTES) / STEP_MINUTES + 1 }, (_, index) => {
    const minutes = OPEN_MINUTES + index * STEP_MINUTES, slotStart = start + minutes * 60000, slotEnd = slotStart + DURATION_MINUTES * 60000;
    return { time: `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`, available: slotStart > now && slotStart <= now + 120 * 86400000 && !windows.some(window => Date.parse(window.start) < slotEnd && Date.parse(window.end) > slotStart) };
  });
}
module.exports = { parseDay, requestedStart, availableSlots, DURATION_MINUTES };
