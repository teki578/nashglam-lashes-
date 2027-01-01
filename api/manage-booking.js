import { hoursUntil, isValidKey, keyToLabel, labelToKey, RESCHEDULE_NOTICE_HOURS } from '../shared/schedule.js';
import { getSettings, isActive, phoneDigits, publicView, requireOpenSlot, requireQuote, slotIsTaken, styleFields } from './_lib/bookings.js';
import { db } from './_lib/clients.js';
import { notify } from './_lib/email.js';
import { ApiError, route, text } from './_lib/http.js';

const hoursLeft = (a) => hoursUntil(labelToKey(a.date), a.timeSlot);

// Clients prove who they are with the email AND phone number used to book.
function ownedBy(a, email, phone) {
  return String(a.customerEmail ?? '').trim().toLowerCase() === email.toLowerCase()
    && phoneDigits(a.customerPhone) === phoneDigits(phone);
}

export default route({
  POST: async (body) => {
    const email = text(body.email, 200);
    const phone = text(body.phone, 40);
    if (!email || phoneDigits(phone).length < 7) throw new ApiError(400, 'invalid_contact');
    const appointments = db().collection('appointments');

    if (body.action === 'lookup') {
      const emails = [...new Set([email, email.toLowerCase()])];
      const snap = await appointments.where('customerEmail', 'in', emails).get();
      return {
        appointments: snap.docs
          .map((d) => ({ ...d.data(), id: d.id }))
          .filter((a) => ownedBy(a, email, phone) && isActive(a) && hoursLeft(a) > 0)
          .sort((a, b) => hoursLeft(a) - hoursLeft(b))
          .map(publicView),
      };
    }

    if (!/^[\w-]{1,64}$/.test(body.id ?? '')) throw new ApiError(404, 'not_found');
    const ref = appointments.doc(body.id);
    const loadOwned = async (tx) => {
      const snap = await tx.get(ref);
      const a = snap.exists ? { ...snap.data(), id: snap.id } : null;
      if (!a || !ownedBy(a, email, phone) || !isActive(a) || !(hoursLeft(a) > 0)) throw new ApiError(404, 'not_found');
      return a;
    };

    if (body.action === 'cancel') {
      const a = await db().runTransaction(async (tx) => {
        const current = await loadOwned(tx);
        tx.update(ref, { status: 'cancelled', cancelledAt: new Date().toISOString() });
        return current;
      });
      await notify('cancelled', a);
      return { ok: true };
    }

    if (body.action === 'reschedule') {
      const q = requireQuote(body);
      if (!isValidKey(body.date)) throw new ApiError(409, 'slot_unavailable');
      const settings = await getSettings();
      // Opening hours and notice here; clashes with other clients inside the transaction.
      requireOpenSlot(body.date, body.time, settings, []);
      const updated = await db().runTransaction(async (tx) => {
        const a = await loadOwned(tx);
        if (hoursLeft(a) < RESCHEDULE_NOTICE_HOURS) throw new ApiError(403, 'too_late');
        if (await slotIsTaken(tx, body.date, body.time, ref.id)) throw new ApiError(409, 'slot_unavailable');
        const changes = {
          ...styleFields(q, body.wispy === true),
          date: keyToLabel(body.date),
          timeSlot: body.time,
          rescheduledAt: new Date().toISOString(),
        };
        tx.update(ref, changes);
        return { ...a, ...changes };
      });
      return { appointment: publicView(updated), emailSent: await notify('rescheduled', updated) };
    }

    throw new ApiError(400, 'invalid_action');
  },
});
