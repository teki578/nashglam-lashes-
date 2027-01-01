import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { ApiError } from './http.js';
import { readServiceAccount } from './service-account.js';

export function db() {
  if (!getApps().length) {
    if (process.env.FIRESTORE_EMULATOR_HOST) {
      initializeApp({ projectId: 'demo-nashglam' });
    } else {
      const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
      if (!raw) {
        console.error('Missing FIREBASE_SERVICE_ACCOUNT environment variable');
        throw new ApiError(503, 'not_configured');
      }
      const { key, problem } = readServiceAccount(raw);
      if (problem) {
        console.error(`FIREBASE_SERVICE_ACCOUNT: ${problem}`);
        throw new ApiError(503, problem);
      }
      try {
        initializeApp({ credential: cert(key) });
      } catch (err) {
        console.error('FIREBASE_SERVICE_ACCOUNT was refused:', err.code);
        throw new ApiError(503, 'firebase_key_damaged');
      }
    }
  }
  return getFirestore();
}
