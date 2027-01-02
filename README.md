# NashGlam Lashes

Website for a private lash studio in Terrebonne, QC: services and prices, gallery, online booking with an Interac e-Transfer deposit, self-serve rescheduling, client reviews, and an owner dashboard. English and French.

## Going live

Do these in order. Publishing the rules before the new site is live would break the old one.

1. **Vercel > Settings > Environment Variables**: add the values listed in [.env.example](.env.example).
2. **Merge and deploy** to Vercel.
3. **Firebase console > Authentication > Users**: copy the owner's *User UID* and put it in [firestore.rules](firestore.rules) in place of `PASTE_ADMIN_UID_HERE`.
4. **Firebase console > Firestore > Rules**: paste the contents of `firestore.rules` and publish.
5. Make one test booking from start to finish.

## Owner dashboard

Open `/#admin` (or click the copyright line three times) and sign in. Set opening hours, days off and the deposit amount, see bookings with client notes, mark deposits as received, and approve reviews before they appear.

### Deposits

A new booking holds the time as *Awaiting deposit*. When the e-Transfer arrives (the client writes the booking number in the message), press **Deposit received**. That confirms the booking and lets the client see the studio address. If the money never comes, press **Cancel** to free the time.

### Booking alerts for the lash tech

Every new, moved or cancelled online booking, and every deposit confirmed automatically, can be emailed to the lash tech.

1. Create a free account at <https://resend.com> **with the email address that should get the alerts**.
2. Create an API key there with *Sending access*.
3. In Vercel, add `RESEND_API_KEY` (the key) and `OWNER_EMAIL` (that same address), then redeploy.

To email clients as well, verify the domain in Resend and add `EMAIL_FROM`.

### Automatic deposit confirmation (Gmail)

`scripts/gmail-deposits.gs` checks Gmail every 5 minutes for Interac deposit emails and confirms the matching booking. Requirements: e-Transfer emails arrive in that Gmail account, and **Autodeposit** is on at the bank.

1. Set `DEPOSIT_SECRET` in Vercel and redeploy.
2. Signed in to that Gmail account, open <https://script.google.com>, create a project and paste in the script.
3. Project Settings > Script properties: add `SITE_URL` (`https://nashglamlashes.com`) and `DEPOSIT_SECRET` (same value as Vercel).
4. Run `checkSetup` and allow access. The log shows what it would do with recent Interac emails, without confirming anything.
5. If the results look right, run `start`. Run `stop` to turn it off.

The script emails you when a deposit needs a look: no booking number, too little money, or a cancelled booking.

### If the calendar shows an error

The red message ends with a short code when the site cannot reach the database. After changing a value in Vercel, redeploy before trying again.

| Code | Meaning |
| --- | --- |
| `firebase_key_unreadable` | `FIREBASE_SERVICE_ACCOUNT` is incomplete. Paste the whole key file again, from `{` to `}`. |
| `firebase_key_wrong_file` | That is not the service account key file. |
| `firebase_key_wrong_project` | The key belongs to another Firebase project. |
| `firebase_key_damaged` | The private key inside the file was changed. Paste it again. |
| `database_7` | The key has no permission to use Firestore. |
| `database_16` | Google refused the key. Generate a new one. |
| `server_error` or `http_500` | Something else. Check the deployment's Logs in Vercel. |

## Where things are

| What | Where |
| --- | --- |
| Services, prices, durations | `shared/catalog.js` |
| Booking rules (48 h notice, 3 h per appointment) | `shared/schedule.js` |
| All text, English and French | `src/i18n/translations.ts` |
| Server: bookings, reviews, emails | `api/` |

## Development

```bash
npm install
npm run dev     # http://localhost:3000, including the /api functions
npm test        # schedule and price rules
npm run lint    # type check
```
