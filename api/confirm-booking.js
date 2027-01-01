import { keyToLabel } from '../shared/schedule.js';
import { publicView, requireQuote, slotIsTaken, styleFields } from './_lib/bookings.js';
import { db, stripe } from './_lib/clients.js';
import { notify } from './_lib/email.js';
import { ApiError, route } from './_lib/http.js';

// Step 2 of booking: save the appointment only once Stripe says the deposit is
// paid. Safe to call again with the same payment; it never books twice.
export default route({
  POST: async ({ paymentIntentId }) => {
    if (!/^pi_\w+$/.test(paymentIntentId ?? '')) throw new ApiError(400, 'invalid_payment');
    const client = stripe();
    const intent = await client.paymentIntents.retrieve(paymentIntentId, { expand: ['latest_charge'] });
    const m = intent.metadata;
    if (intent.status !== 'succeeded' || !m.bookingId) throw new ApiError(402, 'payment_incomplete');

    const ref = db().collection('appointments').doc(m.bookingId);
    const appointment = {
      ...styleFields(requireQuote({ ...m, wispy: m.wispy === '1' }), m.wispy === '1'),
      artist: { id: 'nash', name: 'Nash' },
      date: keyToLabel(m.date),
      timeSlot: m.time,
      customerName: m.name,
      customerEmail: m.email,
      customerPhone: m.phone,
      notes: m.notes || '',
      lang: m.lang,
      status: 'confirmed',
      depositAmount: intent.amount_received / 100,
      paymentIntentId,
      createdAt: new Date().toISOString(),
    };

    const result = await db().runTransaction(async (tx) => {
      const existing = await tx.get(ref);
      if (existing.exists) return { saved: existing.data() };
      if (intent.latest_charge?.refunded) return { taken: true };
      if (await slotIsTaken(tx, m.date, m.time)) return { taken: true };
      tx.create(ref, appointment);
      return { saved: appointment, isNew: true };
    });

    if (result.taken) {
      // Someone else got this time while the card was being charged: give the money back.
      if (!intent.latest_charge?.refunded) {
        await client.refunds.create({ payment_intent: paymentIntentId }, { idempotencyKey: `refund-${paymentIntentId}` });
      }
      throw new ApiError(409, 'slot_taken_refunded');
    }

    const saved = { ...result.saved, id: m.bookingId };
    const emailSent = result.isNew ? await notify('booked', saved) : false;
    return { appointment: publicView(saved), emailSent };
  },
});
