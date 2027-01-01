import { keyToLabel } from '../shared/schedule.js';
import { AWAITING_DEPOSIT, getSettings, isActive, newBookingId, ownedBy, phoneDigits, publicView, requireOpenSlot, requireQuote, styleFields, findClash } from './_lib/bookings.js';
import { db } from './_lib/clients.js';
import { notify } from './_lib/email.js';
import { ApiError, isEmail, route, text } from './_lib/http.js';

const MAX_UNPAID = 2; // stops one person from holding many times without paying

// Holds the time. The owner marks the deposit as received in the dashboard,
// which confirms the booking and reveals the studio address to the client.
export default route({
  POST: async (body) => {
    const name = text(body.name, 100);
    const email = text(body.email, 200).toLowerCase();
    const phone = text(body.phone, 40);
    if (!name || !isEmail(email) || phoneDigits(phone).length < 7) throw new ApiError(400, 'invalid_contact');
    if (!process.env.ETRANSFER_EMAIL) {
      console.error('Missing ETRANSFER_EMAIL environment variable');
      throw new ApiError(503, 'not_configured');
    }

    const q = requireQuote(body);
    const settings = await getSettings();
    // Opening hours and notice here; clashes with other clients inside the transaction.
    requireOpenSlot(body.date, body.time, settings, []);

    const ref = db().collection('appointments').doc(newBookingId());
    const appointment = {
      ...styleFields(q, body.wispy === true),
      artist: { id: 'nash', name: 'Nash' },
      date: keyToLabel(body.date),
      timeSlot: body.time,
      customerName: name,
      customerEmail: email,
      customerPhone: phone,
      notes: text(body.notes, 500),
      lang: body.lang === 'fr' ? 'fr' : 'en',
      status: AWAITING_DEPOSIT,
      depositAmount: settings.depositAmount,
      createdAt: new Date().toISOString(),
    };

    const result = await db().runTransaction(async (tx) => {
      const clash = await findClash(tx, body.date, body.time);
      if (clash) {
        // The same client pressing the button again gets their booking back.
        if (ownedBy(clash, email, phone) && clash.timeSlot === body.time) return { saved: clash };
        throw new ApiError(409, 'slot_unavailable');
      }
      const mine = await tx.get(db().collection('appointments').where('customerEmail', '==', email));
      const unpaid = mine.docs.filter((d) => isActive(d.data()) && d.data().status === AWAITING_DEPOSIT);
      if (unpaid.length >= MAX_UNPAID) throw new ApiError(429, 'too_many_unpaid');
      tx.create(ref, appointment);
      return { saved: { ...appointment, id: ref.id }, isNew: true };
    });

    return {
      appointment: publicView(result.saved),
      emailSent: result.isNew ? await notify('booked', result.saved) : false,
    };
  },
});
