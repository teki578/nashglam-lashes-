import { stripe } from './_lib/clients.js';
import { getBusy, getSettings, newBookingId, phoneDigits, requireOpenSlot, requireQuote } from './_lib/bookings.js';
import { ApiError, isEmail, route, text } from './_lib/http.js';

// Step 1 of booking: check everything, then ask Stripe for a deposit payment.
// The booking details travel with the payment so step 2 can trust them.
export default route({
  POST: async (body) => {
    const name = text(body.name, 100);
    const email = text(body.email, 200).toLowerCase();
    const phone = text(body.phone, 40);
    if (!name || !isEmail(email) || phoneDigits(phone).length < 7) throw new ApiError(400, 'invalid_contact');

    const q = requireQuote(body);
    const client = stripe();
    const [settings, busy] = await Promise.all([getSettings(), getBusy()]);
    requireOpenSlot(body.date, body.time, settings, busy);

    const bookingId = newBookingId();
    const intent = await client.paymentIntents.create({
      amount: Math.round(settings.depositAmount * 100),
      currency: 'cad',
      payment_method_types: ['card'],
      receipt_email: email,
      description: `NashGlam deposit ${bookingId}: ${q.service.name}, ${body.date} ${body.time}`,
      metadata: {
        bookingId,
        serviceId: q.service.id,
        optionId: q.option.id,
        wispy: body.wispy === true ? '1' : '',
        date: body.date,
        time: body.time,
        name,
        email,
        phone,
        notes: text(body.notes, 500),
        lang: body.lang === 'fr' ? 'fr' : 'en',
      },
    });
    return { clientSecret: intent.client_secret, depositAmount: settings.depositAmount };
  },
});
