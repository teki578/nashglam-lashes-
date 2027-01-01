import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

// The script runs in Google Apps Script, so load it here with stand-ins for Google's services.
function load({ messages = [], site = () => ({ code: 200, result: 'confirmed' }) } = {}) {
  const props = { SITE_URL: 'https://x.test/', DEPOSIT_SECRET: 's' };
  const calls = [];
  const alerts = [];
  const store = { getProperty: (k) => props[k] ?? null, setProperty: (k, v) => { props[k] = v; } };
  const ctx = vm.createContext({
    console: { log() {}, error() {} },
    PropertiesService: { getScriptProperties: () => store },
    LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }) },
    GmailApp: { search: () => [{ getMessages: () => messages }] },
    MailApp: { sendEmail: (...a) => alerts.push(a) },
    Session: { getEffectiveUser: () => ({ getEmail: () => 'owner@x.test' }) },
    UrlFetchApp: {
      fetch: (url, o) => {
        calls.push({ url, auth: o.headers.Authorization, ...JSON.parse(o.payload) });
        const r = site();
        return { getResponseCode: () => r.code, getContentText: () => JSON.stringify({ result: r.result }) };
      },
    },
  });
  vm.runInContext(readFileSync(new URL('../scripts/gmail-deposits.gs', import.meta.url), 'utf8'), ctx);
  return { ...ctx, calls, alerts };
}

const AUTH = 'mx.google.com; dkim=pass header.i=@payments.interac.ca; spf=pass smtp.mailfrom=x; dmarc=pass (p=REJECT) header.from=payments.interac.ca';
// Assumed wording: replace with a real (anonymized) email once we have one.
const EN = "INTERAC e-Transfer: You've received $25.00 from JANE DOE and it has been automatically deposited.";
const FR = 'Virement INTERAC : Vous avez reçu 1 025,50 $ de JANE DOE et le montant a été automatiquement déposé.';
const mail = (subject, body, over = {}) => ({
  getId: () => over.id ?? 'm1', getDate: () => new Date(), getSubject: () => subject, getPlainBody: () => body,
  getFrom: () => over.from ?? 'Interac <notify@payments.interac.ca>', getHeader: () => over.auth ?? AUTH,
});

test('reads amount and booking number in English and French', () => {
  const { readDeposit } = load();
  assert.deepEqual({ ...readDeposit(EN, 'Message: lash abcd2345 thanks') }, { deposited: true, amount: 25, bookingId: 'LASH-ABCD2345' });
  assert.deepEqual({ ...readDeposit(FR, 'LASH-ABCD2345') }, { deposited: true, amount: 1025.5, bookingId: 'LASH-ABCD2345' });
  assert.equal(readDeposit(EN, 'LASH-ABCD2345 LASH-WXYZ6789').bookingId, null);
});

test('confirms once, then leaves the email alone', () => {
  const s = load({ messages: [mail(EN, 'LASH-ABCD2345')] });
  s.checkDeposits();
  s.checkDeposits();
  assert.deepEqual(s.calls, [{ url: 'https://x.test/api/deposit-received', auth: 'Bearer s', bookingId: 'LASH-ABCD2345', amount: 25 }]);
  assert.equal(s.alerts.length, 0);
});

test('fake senders and transfers not yet deposited never confirm', () => {
  const s = load({ messages: [
    mail(EN, 'LASH-ABCD2345', { id: 'a', from: 'notify@payments.interac.ca <x@evil.com>' }),
    mail(EN, 'LASH-ABCD2345', { id: 'b', auth: AUTH.replace('dmarc=pass', 'dmarc=fail') }),
    mail(EN, 'LASH-ABCD2345', { id: 'c', from: 'x@notinterac.ca' }),
    mail('INTERAC e-Transfer: JANE DOE sent you money.', 'LASH-ABCD2345 automatically deposited $25.00', { id: 'd' }),
  ] });
  s.checkDeposits();
  assert.equal(s.calls.length, 0);
  assert.equal(s.alerts.length, 1); // the real but not deposited one
});

test('the client cannot fake the amount in their message', () => {
  const s = load({ messages: [mail(EN.replace('25.00', '0.01'), '$25.00 LASH-ABCD2345')] });
  s.checkDeposits();
  assert.equal(s.calls[0].amount, 0.01);
});

test('unclear deposits go to the owner', () => {
  const s = load({ messages: [mail(EN, 'for lashes'), mail(EN, 'LASH-ABCD2345', { id: 'm2' })], site: () => ({ code: 200, result: 'amount_too_low' }) });
  s.checkDeposits();
  s.checkDeposits();
  assert.equal(s.alerts.length, 2);
});

test('retries when the website is down', () => {
  let code = 500;
  const s = load({ messages: [mail(EN, 'LASH-ABCD2345')], site: () => ({ code, result: 'confirmed' }) });
  s.checkDeposits();
  code = 200;
  s.checkDeposits();
  s.checkDeposits();
  assert.equal(s.calls.length, 2);
});
