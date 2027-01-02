import { randomInt } from 'node:crypto';
import { quote } from '../../shared/catalog.js';
import { getSlots, isValidKey, keyToLabel, labelToKey, normalizeSettings, overlaps } from '../../shared/schedule.js';
import { db } from './clients.js';
import { normalizeTheme } from '../../shared/themes.js';
import { ApiError } from './http.js';

export const AWAITING_DEPOSIT = 'awaiting-deposit';

export const isActive = (a) => a.status !== 'cancelled' && a.status !== 'no-show';

export const phoneDigits = (phone) => String(phone ?? '').replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '');

export function newBookingId() {
  const alphabet = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  return 'LASH-' + Array.from({ length: 8 }, () => alphabet[randomInt(alphabet.length)]).join('');
}

export async function getSettings() {
  const snap = await db().doc('settings/availability').get();
  return normalizeSettings(snap.data());
}

export async function getTheme() {
  const snap = await db().doc('settings/theme').get();
  return normalizeTheme(snap.data()?.id);
}

/** Booked times only: no names, emails or phone numbers. */
export async function getBusy() {
  const snap = await db().collection('appointments').select('date', 'timeSlot', 'status').get();
  return snap.docs
    .map((d) => d.data())
    .filter(isActive)
    .map((a) => ({ date: labelToKey(a.date), time: a.timeSlot }));
}

export function requireQuote({ serviceId, optionId, wispy }) {
  const q = quote(serviceId, optionId, wispy === true);
  if (!q) throw new ApiError(400, 'invalid_service');
  return q;
}

export function requireOpenSlot(dateKey, time, settings, busy) {
  const ok = isValidKey(dateKey)
    && getSlots(dateKey, settings, busy).some((s) => s.time === time && s.available);
  if (!ok) throw new ApiError(409, 'slot_unavailable');
}

/**
 * Returns the booking that clashes with this time, if any.
 * Must run inside a transaction so two clients can never take the same time.
 */
export async function findClash(tx, dateKey, time, ignoreId) {
  const snap = await tx.get(db().collection('appointments').where('date', '==', keyToLabel(dateKey)));
  const clash = snap.docs.find((d) => d.id !== ignoreId && isActive(d.data()) && overlaps(d.data().timeSlot, time));
  return clash ? { ...clash.data(), id: clash.id } : null;
}

// Clients prove who they are with the email AND phone number used to book.
export function ownedBy(a, email, phone) {
  return String(a.customerEmail ?? '').trim().toLowerCase() === email.toLowerCase()
    && phoneDigits(a.customerPhone) === phoneDigits(phone);
}

export const styleFields = (q, wispy) => ({
  style: { id: q.service.id, name: q.service.name, durationMin: q.service.durationMin },
  selectedServiceOption: q.option,
  wantsWispySet: wispy,
  totalPrice: q.total,
});

/** What a client may see about their own booking. */
export const publicView = (a) => ({
  id: a.id,
  style: { id: a.style?.id, name: a.style?.name, durationMin: a.style?.durationMin },
  selectedServiceOption: a.selectedServiceOption ?? null,
  wantsWispySet: !!a.wantsWispySet,
  date: a.date,
  timeSlot: a.timeSlot,
  customerName: a.customerName,
  customerEmail: a.customerEmail,
  customerPhone: a.customerPhone,
  totalPrice: a.totalPrice,
  depositAmount: a.depositAmount ?? 25,
  status: a.status ?? 'confirmed',
  // The home address is private until the deposit is in.
  address: (a.status !== AWAITING_DEPOSIT && process.env.STUDIO_ADDRESS) || null,
  payTo: (a.status === AWAITING_DEPOSIT && process.env.ETRANSFER_EMAIL) || null,
});
