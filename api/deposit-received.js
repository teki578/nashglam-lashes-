import { createHash, timingSafeEqual } from 'node:crypto';
import { AWAITING_DEPOSIT, isActive } from './_lib/bookings.js';
import { db } from './_lib/clients.js';
import { notify } from './_lib/email.js';
import { ApiError, route } from './_lib/http.js';

const hash = (s) => createHash('sha256').update(s).digest();

// Called by scripts/gmail-deposits.gs when an e-Transfer arrives. Only a caller
// with DEPOSIT_SECRET gets in. Answers 200 with a result the script can act on.
export default route({
  POST: async (body, _res, req) => {
    const secret = process.env.DEPOSIT_SECRET ?? '';
    if (secret.length < 20) {
      console.error('DEPOSIT_SECRET is missing or shorter than 20 characters');
      throw new ApiError(503, 'not_configured');
    }
    if (!timingSafeEqual(hash(req.headers?.authorization ?? ''), hash(`Bearer ${secret}`))) {
      throw new ApiError(401, 'unauthorized');
    }
    const amount = Number(body.amount);
    if (!/^LASH-[A-Z0-9]{8}$/.test(body.bookingId ?? '') || !(amount > 0)) throw new ApiError(400, 'invalid_deposit');

    const ref = db().collection('appointments').doc(body.bookingId);
    const outcome = await db().runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists) return { result: 'not_found' };
      const a = { ...snap.data(), id: snap.id };
      if (!isActive(a)) return { result: 'cancelled' };
      if (a.status !== AWAITING_DEPOSIT) return { result: 'already_confirmed' };
      if (amount < a.depositAmount) return { result: 'amount_too_low' };
      const changes = { status: 'confirmed', depositReceivedAt: new Date().toISOString(), depositReceivedAmount: amount };
      tx.update(ref, changes);
      return { result: 'confirmed', saved: { ...a, ...changes } };
    });
    if (outcome.saved) await notify('confirmed', outcome.saved);
    return { result: outcome.result };
  },
});
