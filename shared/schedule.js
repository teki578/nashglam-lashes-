// Opening hours and time-slot rules, shared by the website and the server so
// both always agree. All times are studio time, whatever the visitor's timezone.

export const TIMEZONE = 'America/Toronto';
export const SLOT_STEP_MIN = 30;
export const BLOCK_MIN = 180; // each appointment reserves 3 hours
export const MIN_NOTICE_HOURS = 48;
export const RESCHEDULE_NOTICE_HOURS = 24;

const HOUR_MS = 60 * 60 * 1000;
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
  'August', 'September', 'October', 'November', 'December'];

/**
 * @typedef {{ open: boolean, start: string, end: string }} DayHours
 * @typedef {{ weeklyHours: Record<number, DayHours>, blockedDates: string[], dateHours: Record<string, DayHours>, depositAmount: number }} Settings
 *   dateHours holds hours for single dates (YYYY-MM-DD) and wins over weeklyHours; blockedDates wins over both.
 * @typedef {{ date: string, time: string }} Busy  date is YYYY-MM-DD, time is "02:30 PM"
 */

const weekday = { open: true, start: '09:00', end: '20:00' };

/** @type {Settings} */
export const DEFAULT_SETTINGS = {
  weeklyHours: {
    0: { open: true, start: '10:00', end: '18:00' },
    1: weekday, 2: weekday, 3: weekday, 4: weekday, 5: weekday,
    6: { open: false, start: '10:00', end: '14:00' },
  },
  blockedDates: [],
  dateHours: {},
  depositAmount: 25,
};

/**
 * @param {any} data
 * @returns {Settings}
 */
export function normalizeSettings(data) {
  const deposit = Number(data?.depositAmount);
  return {
    weeklyHours: { ...DEFAULT_SETTINGS.weeklyHours, ...(data?.weeklyHours ?? {}) },
    blockedDates: Array.isArray(data?.blockedDates) ? data.blockedDates : [],
    dateHours: { ...(data?.dateHours ?? {}) },
    depositAmount: deposit >= 1 ? deposit : DEFAULT_SETTINGS.depositAmount,
  };
}

/** "02:30 PM" -> 870. Returns NaN when malformed. @param {string} time */
export function parseTime(time) {
  const m = /^(\d{1,2}):(\d{2}) (AM|PM)$/.exec(time ?? '');
  if (!m) return NaN;
  return ((Number(m[1]) % 12) + (m[3] === 'PM' ? 12 : 0)) * 60 + Number(m[2]);
}

/** 870 -> "02:30 PM" @param {number} mins */
export function formatTime(mins) {
  const h = Math.floor(mins / 60);
  const pad = (/** @type {number} */ n) => String(n).padStart(2, '0');
  return `${pad(h % 12 || 12)}:${pad(mins % 60)} ${h >= 12 ? 'PM' : 'AM'}`;
}

/** "2026-07-10" -> "July 10, 2026" (the format stored on appointments) @param {string} key */
export function keyToLabel(key) {
  const [y, m, d] = key.split('-').map(Number);
  return `${MONTHS[m - 1]} ${d}, ${y}`;
}

/** "July 10, 2026" -> "2026-07-10", or '' when malformed @param {string} label */
export function labelToKey(label) {
  const m = /^(\w+) (\d{1,2}), (\d{4})$/.exec(label ?? '');
  const month = m ? MONTHS.indexOf(m[1]) + 1 : 0;
  if (!m || !month) return '';
  return `${m[3]}-${String(month).padStart(2, '0')}-${m[2].padStart(2, '0')}`;
}

/** @param {string} key */
export function isValidKey(key) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key ?? '')) return false;
  const d = new Date(`${key}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === key;
}

const zoneFormat = new Intl.DateTimeFormat('en-US', {
  timeZone: TIMEZONE, hourCycle: 'h23',
  year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric',
});

/** @param {number} utcMs */
function zoneOffset(utcMs) {
  /** @type {Record<string, number>} */
  const p = {};
  for (const part of zoneFormat.formatToParts(utcMs)) p[part.type] = Number(part.value);
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - utcMs;
}

/** Studio-local date and time -> UTC milliseconds @param {string} key @param {number} mins */
export function toUtcMs(key, mins) {
  const [y, m, d] = key.split('-').map(Number);
  const wall = Date.UTC(y, m - 1, d, 0, mins);
  const guess = wall - zoneOffset(wall);
  return wall - zoneOffset(guess);
}

/** @param {string} key @param {string} time @param {number} [now] */
export function hoursUntil(key, time, now = Date.now()) {
  return (toUtcMs(key, parseTime(time)) - now) / HOUR_MS;
}

/** @param {string} a @param {string} b */
export function overlaps(a, b) {
  return Math.abs(parseTime(a) - parseTime(b)) < BLOCK_MIN;
}

/**
 * The opening hours on one date, or null when the studio is closed.
 * @param {string} key
 * @param {Settings} settings
 * @returns {DayHours | null}
 */
export function getDayHours(key, settings) {
  if (settings.blockedDates.includes(key)) return null;
  const day = settings.dateHours[key] ?? settings.weeklyHours[new Date(`${key}T00:00:00Z`).getUTCDay()];
  return day?.open && day.start && day.end ? day : null;
}

/**
 * @param {string} key
 * @param {Settings} settings
 * @param {Busy[]} busy
 * @param {number} [now]
 * @returns {{ time: string, available: boolean }[]}
 */
export function getSlots(key, settings, busy, now = Date.now()) {
  const day = getDayHours(key, settings);
  if (!day) return [];

  const toMins = (/** @type {string} */ s) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3, 5));
  const taken = busy.filter((b) => b.date === key);
  const midnight = toUtcMs(key, 0);
  const slots = [];
  for (let m = toMins(day.start); m + SLOT_STEP_MIN <= toMins(day.end); m += SLOT_STEP_MIN) {
    const time = formatTime(m);
    // Cheap check first; the exact (DST-aware) one only matters near the cutoff.
    const rough = (midnight - now) / HOUR_MS + m / 60;
    const notice = Math.abs(rough - MIN_NOTICE_HOURS) > 2 ? rough : hoursUntil(key, time, now);
    slots.push({
      time,
      available: notice > MIN_NOTICE_HOURS && !taken.some((b) => overlaps(b.time, time)),
    });
  }
  return slots;
}
