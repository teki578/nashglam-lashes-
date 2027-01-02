import { AWAITING_DEPOSIT } from './bookings.js';

// Emails are optional: without RESEND_API_KEY and EMAIL_FROM nothing is sent
// and the website does not claim that an email is on its way.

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

async function send(to, subject, html) {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: process.env.EMAIL_FROM, to, subject, html }),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}: ${await res.text()}`);
}

const table = (rows) => `<table cellpadding="6">${rows
  .filter(([, v]) => v)
  .map(([k, v]) => `<tr><td><b>${esc(k)}</b></td><td>${esc(v)}</td></tr>`).join('')}</table>`;

/** Returns true only if the client's email was accepted. Never throws: a mail problem must not undo a booking. */
export async function notify(kind, a) {
  if (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM) return false;
  const c = COPY[a.lang === 'fr' ? 'fr' : 'en'];
  const deposit = a.depositAmount ?? 25;
  const service = `${a.style?.name} – ${a.selectedServiceOption?.label ?? ''}${a.wantsWispySet ? ' + Wispy' : ''}`;
  const live = kind !== 'cancelled';
  const unpaid = live && a.status === AWAITING_DEPOSIT;
  const client = `<p>${c.hi} ${esc(a.customerName)},</p><p>${c[kind]}.</p>${table([
    [c.service, service], [c.date, a.date], [c.time, a.timeSlot],
    [c.address, live && !unpaid && process.env.STUDIO_ADDRESS],
    [c.deposit, live && `$${deposit}`], [c.payTo, unpaid && process.env.ETRANSFER_EMAIL], [c.message, unpaid && a.id],
    [c.due, live && `$${a.totalPrice - deposit}`], [c.id, a.id],
  ])}${live ? `<p>${c.policy}</p>` : ''}<p>NashGlam Lashes</p>`;

  const jobs = [send(a.customerEmail, `NashGlam Lashes – ${c[kind]}`, client)];
  if (process.env.OWNER_EMAIL) {
    jobs.push(send(process.env.OWNER_EMAIL, `Booking ${kind}: ${a.customerName}, ${a.date} ${a.timeSlot}`, table([
      ['Client', a.customerName], ['Phone', a.customerPhone], ['Email', a.customerEmail],
      ['Service', service], ['Date', a.date], ['Time', a.timeSlot], ['Notes', a.notes], ['Booking', a.id],
    ])));
  }
  const results = await Promise.allSettled(jobs);
  results.forEach((r) => r.status === 'rejected' && console.error('Email failed:', r.reason));
  return results[0].status === 'fulfilled';
}
