# NashGlam Lashes

Website for a private lash studio in Terrebonne, QC: services and prices, gallery, online booking with a Stripe deposit, self-serve rescheduling, client reviews, and an owner dashboard. English and French.

## Going live

Do these in order. Publishing the rules before the new site is live would break the old one.

1. **Vercel > Settings > Environment Variables**: add the values listed in [.env.example](.env.example).
   `STRIPE_SECRET_KEY` and `VITE_STRIPE_PUBLIC_KEY` must be a matching pair. Test keys (`sk_test_`, `pk_test_`) never collect real money.
2. **Merge and deploy** to Vercel.
3. **Firebase console > Authentication > Users**: copy the owner's *User UID* and put it in [firestore.rules](firestore.rules) in place of `PASTE_ADMIN_UID_HERE`.
4. **Firebase console > Firestore > Rules**: paste the contents of `firestore.rules` and publish.
5. Make one test booking from start to finish.

## Owner dashboard

Open `/#admin` (or click the copyright line three times) and sign in. Set opening hours, days off and the deposit amount, see bookings with client notes, and approve reviews before they appear.

## Where things are

| What | Where |
| --- | --- |
| Services, prices, durations | `shared/catalog.js` |
| Booking rules (48 h notice, 3 h per appointment) | `shared/schedule.js` |
| All text, English and French | `src/i18n/translations.ts` |
| Server: payments, bookings, reviews, emails | `api/` |

## Development

```bash
npm install
npm run dev     # http://localhost:3000, including the /api functions
npm test        # schedule and price rules
npm run lint    # type check
```
