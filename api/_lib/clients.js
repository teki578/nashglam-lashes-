import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import Stripe from 'stripe';
import { ApiError } from './http.js';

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
      initializeApp({ credential: cert(JSON.parse(raw)) });
    }
  }
  return getFirestore();
}

export function stripe() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) {
    console.error('Missing STRIPE_SECRET_KEY environment variable');
    throw new ApiError(503, 'not_configured');
  }
  return new Stripe(key);
}
