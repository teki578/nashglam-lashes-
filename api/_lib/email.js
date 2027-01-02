import { AWAITING_DEPOSIT } from './bookings.js';

// Emails are optional and sent with Resend (RESEND_API_KEY).
// - OWNER_EMAIL: alerts for the lash tech. Works without a verified domain when it
//   is the address of the Resend account itself.
// - EMAIL_FROM: a sender on a verified domain, needed to email clients. Without it
//   they get no email and the website does not claim one is on its way.
const TEST_SENDER = 'NashGlam Lashes <onboarding@resend.dev>';
const DASHBOARD_URL = 'https://nashglamlashes.com/#admin';

const OWNER_TITLE = {
  booked: 'New booking',
  confirmed: 'Deposit received',
  rescheduled: 'Booking moved',
  cancelled: 'Booking cancelled',
};

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const COPY = {
  en: {
    booked: 'Your time is held, please send your deposit',
    confirmed: 'Your deposit is received and your lash appointment is confirmed',
    rescheduled: 'Your lash appointment has been moved',
    cancelled: 'Your lash appointment is cancelled',
    hi: 'Hi', service: 'Service', date: 'Date', time: 'Time', address: 'Address', id: 'Booking number',
    deposit: 'Deposit', due: 'Left to pay at the studio after the deposit', payTo: 'Send Interac e-Transfer to', message: 'Message to include',
    policy: 'You can move your appointment on our website up to 24 hours before. Deposits are non-refundable.',
  },
  fr: {
    booked: 'Votre créneau est réservé, veuillez envoyer votre dépôt',
    confirmed: 'Votre dépôt est reçu et votre rendez-vous cils est confirmé',
    rescheduled: 'Votre rendez-vous cils a été déplacé',
    cancelled: 'Votre rendez-vous cils est annulé',
    hi: 'Bonjour', service: 'Service', date: 'Date', time: 'Heure', address: 'Adresse', id: 'Numéro de réservation',
    deposit: 'Dépôt', due: 'Solde à payer au studio après le dépôt', payTo: 'Envoyer le virement Interac à', message: 'Message à inclure',
    policy: 'Vous pouvez déplacer votre rendez-vous sur notre site jusqu’à 24 heures avant. Le dépôt est non remboursable.',
  },
};

async function send(to, subject, html, replyTo) {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: process.env.EMAIL_FROM || TEST_SENDER, to, subject, html, reply_to: replyTo }),
    signal: AbortSignal.timeout(8000), // a slow mail service must not hold up the booking
  });
  if (!res.ok) throw new Error(`Resend ${res.status}: ${await res.text()}`);
}

const table = (rows) => `<table cellpadding="6">${rows
  .filter(([, v]) => v)
  .map(([k, v]) => `<tr><td><b>${esc(k)}</b></td><td>${esc(v)}</td></tr>`).join('')}</table>`;

const serviceName = (a) =>
  `${a.style?.name} – ${a.selectedServiceOption?.label ?? ''}${a.wantsWispySet ? ' + Wispy' : ''}`;

function sendToClient(kind, a) {
  const c = COPY[a.lang === 'fr' ? 'fr' : 'en'];
  const deposit = a.depositAmount ?? 25;
  const live = kind !== 'cancelled';
  const unpaid = live && a.status === AWAITING_DEPOSIT;
  return send(a.customerEmail, `NashGlam Lashes – ${c[kind]}`, `<p>${c.hi} ${esc(a.customerName)},</p><p>${c[kind]}.</p>${table([
    [c.service, serviceName(a)], [c.date, a.date], [c.time, a.timeSlot],
    [c.address, live && !unpaid && process.env.STUDIO_ADDRESS],
    [c.deposit, live && `$${deposit}`], [c.payTo, unpaid && process.env.ETRANSFER_EMAIL], [c.message, unpaid && a.id],
    [c.due, live && `$${a.totalPrice - deposit}`], [c.id, a.id],
  ])}${live ? `<p>${c.policy}</p>` : ''}<p>NashGlam Lashes</p>`);
}

function sendToOwner(kind, a) {
  const deposit = a.depositAmount ?? 25;
  const received = a.status === AWAITING_DEPOSIT ? 'not received yet' : 'received';
  const html = `<h2>${OWNER_TITLE[kind]}</h2>${table([
    ['Client', a.customerName], ['Phone', a.customerPhone], ['Email', a.customerEmail],
    ['Service', serviceName(a)], ['Date', a.date], ['Time', a.timeSlot], ['Notes', a.notes],
    ['Price', `$${a.totalPrice}`], ['Deposit', `$${deposit} (${received})`],
    ['Left to pay at the studio', `$${a.totalPrice - deposit}`], ['Booking number', a.id],
  ])}<p><a href="${DASHBOARD_URL}">Open the dashboard</a></p>`;
  // Replying to the alert writes to the client.
  return send(process.env.OWNER_EMAIL, `${OWNER_TITLE[kind]}: ${a.customerName}, ${a.date} ${a.timeSlot}`, html, a.customerEmail);
}

/** Returns true only if the client's email was accepted. Never throws: a mail problem must not undo a booking. */
export async function notify(kind, a) {
  if (!process.env.RESEND_API_KEY) return false;
  const emailsClient = !!process.env.EMAIL_FROM;
  const [client, owner] = await Promise.allSettled([
    emailsClient ? sendToClient(kind, a) : null,
    process.env.OWNER_EMAIL ? sendToOwner(kind, a) : null,
  ]);
  for (const r of [client, owner]) {
    if (r.status === 'rejected') console.error('Email failed:', r.reason);
  }
  return emailsClient && client.status === 'fulfilled';
}
