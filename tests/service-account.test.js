import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readServiceAccount } from '../api/_lib/service-account.js';

const file = { type: 'service_account', project_id: 'nashglamlashesadmin', private_key: '-----BEGIN-----\nabc\n-----END-----\n', client_email: 'a@b' };
const good = JSON.stringify(file, null, 2);

test('the Firebase key survives common paste mistakes', () => {
  for (const raw of [good, `'${good}'`, `FIREBASE_SERVICE_ACCOUNT=${good}\n`, good.replace(/\\n/g, '\n'), JSON.stringify(good)]) {
    assert.deepEqual(readServiceAccount(raw).key, file);
  }
});

test('an unusable Firebase key is explained', () => {
  assert.equal(readServiceAccount(good.slice(0, -9)).problem, 'firebase_key_unreadable');
  assert.equal(readServiceAccount(file.private_key).problem, 'firebase_key_unreadable');
  assert.equal(readServiceAccount('{"apiKey":"x"}').problem, 'firebase_key_wrong_file');
  assert.equal(readServiceAccount(JSON.stringify({ ...file, project_id: 'other' })).problem, 'firebase_key_wrong_project');
});
