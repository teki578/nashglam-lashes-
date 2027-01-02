import assert from 'node:assert/strict';
import { test } from 'node:test';
import { quote } from '../shared/catalog.js';
import { DEFAULT_SETTINGS, getSlots, isValidKey, keyToLabel, labelToKey, normalizeSettings, parseTime, formatTime, toUtcMs } from '../shared/schedule.js';

const now = Date.UTC(2026, 6, 1, 12); // Wed July 1 2026, 08:00 in Terrebonne
const open = (key, busy = [], settings = DEFAULT_SETTINGS) =>
  getSlots(key, settings, busy, now).filter((s) => s.available).map((s) => s.time);

test('dates and times survive a round trip', () => {
  assert.equal(labelToKey(keyToLabel('2026-07-05')), '2026-07-05');
  for (const m of [0, 570, 720, 870, 1439]) assert.equal(parseTime(formatTime(m)), m);
  assert.equal(isValidKey('2026-02-30'), false);
});

test('studio time is converted correctly in summer and winter', () => {
  assert.equal(toUtcMs('2026-07-10', 600), Date.UTC(2026, 6, 10, 14));
  assert.equal(toUtcMs('2026-12-10', 600), Date.UTC(2026, 11, 10, 15));
});

test('closed days and blocked dates have no slots', () => {
  assert.deepEqual(open('2026-07-11'), []); // Saturday
  assert.deepEqual(open('2026-07-10', [], { ...DEFAULT_SETTINGS, blockedDates: ['2026-07-10'] }), []);
});

test('48 hours notice is required', () => {
  assert.deepEqual(open('2026-07-02'), []);
  assert.equal(open('2026-07-03')[0], '09:00 AM');
  assert.equal(getSlots('2026-07-03', DEFAULT_SETTINGS, [], now + 2 * 3600e3).find((s) => s.available).time, '10:30 AM');
});

test('a booking blocks three hours on either side', () => {
  const free = open('2026-07-10', [{ date: '2026-07-10', time: '01:00 PM' }]);
  assert.ok(free.includes('10:00 AM') && free.includes('04:00 PM'));
  assert.ok(!free.includes('10:30 AM') && !free.includes('03:30 PM'));
});

test('bad settings fall back to safe values', () => {
  assert.equal(normalizeSettings({ depositAmount: 0 }).depositAmount, 25);
  assert.equal(normalizeSettings(undefined).weeklyHours[1].open, true);
});

test('prices come from the catalog', () => {
  // Full set, then 1, 2, 3 and 4 week refills.
  const table = {
    lash_classic: [90, 40, 55, 65, 75],
    lash_hybrid: [95, 45, 60, 70, 80],
    lash_wetset: [95, 45, 60, 70, 80],
    lash_volume: [105, 50, 65, 75, 90],
  };
  for (const [id, prices] of Object.entries(table)) {
    assert.deepEqual(['full', 'refill_1w', 'refill_2w', 'refill_3w', 'refill_4w'].map((o) => quote(id, o, false).total), prices);
  }
  assert.equal(quote('lash_volume', 'refill_2w', true).total, 70);
  assert.equal(quote('lash_volume', 'free', false), null);
});

test('hours for one date win over weekly hours, and a blocked date wins over both', () => {
  const dateHours = { '2026-07-10': { open: true, start: '12:00', end: '13:00' }, '2026-07-11': { open: true, start: '10:00', end: '11:00' } };
  const settings = { ...DEFAULT_SETTINGS, dateHours };
  const times = (key, s = settings) => getSlots(key, s, [], Date.UTC(2026, 6, 1)).map((x) => x.time);
  assert.deepEqual(times('2026-07-10'), ['12:00 PM', '12:30 PM']);
  assert.deepEqual(times('2026-07-11'), ['10:00 AM', '10:30 AM']); // Saturday, normally closed
  assert.deepEqual(times('2026-07-10', { ...settings, blockedDates: ['2026-07-10'] }), []);
  assert.deepEqual(normalizeSettings({}).dateHours, {});
});
