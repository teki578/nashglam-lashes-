import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { notify } from '../api/_lib/email.js';

const booking = {
  id: 'LASH-ABCD2345', style: { name: 'Classic' }, selectedServiceOption: { label: '1 Week Refill' },
  customerName: 'Ann <b>', customerEmail: 'ann@x.com', customerPhone: '5145550000', notes: 'latex allergy',
  date: 'July 10, 2026', timeSlot: '02:30 PM', totalPrice: 40, depositAmount: 25, status: 'awaiting-deposit',
};
let sent;
let respond;

beforeEach(() => {
  sent = [];
  respond = () => new Response('{}');
  globalThis.fetch = async (_url, options) => {
    sent.push(JSON.parse(options.body));
    return respond();
  };
  process.env.RESEND_API_KEY = 'key';
  process.env.OWNER_EMAIL = 'owner@x.com';
  delete process.env.EMAIL_FROM;
});

test('the lash tech is alerted without a verified domain, and the client is not', async () => {
  assert.equal(await notify('booked', booking), false); // false: no email to the client
  assert.equal(sent.length, 1);
  const [mail] = sent;
  assert.equal(mail.to, 'owner@x.com');
  assert.equal(mail.reply_to, 'ann@x.com');
  assert.match(mail.from, /onboarding@resend\.dev/);
  assert.match(mail.subject, /^New booking: .*July 10, 2026 02:30 PM$/);
  for (const text of ['5145550000', 'latex allergy', '1 Week Refill', 'not received yet', '$15', '#admin']) {
    assert.ok(mail.html.includes(text), text);
  }
  assert.ok(!mail.html.includes('Ann <b>')); // names cannot inject HTML
});

test('with a verified domain both get an email', async () => {
  process.env.EMAIL_FROM = 'NashGlam <bookings@x.com>';
  assert.equal(await notify('booked', booking), true);
  assert.deepEqual(sent.map((m) => m.to), ['ann@x.com', 'owner@x.com']);
});

test('a mail failure never breaks the booking', async () => {
  respond = () => new Response('no', { status: 403 });
  assert.equal(await notify('booked', booking), false);
});
