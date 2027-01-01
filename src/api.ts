import type { Appointment, Review } from './types';
import type { Busy, Settings } from '../shared/schedule.js';

export class ApiError extends Error {}

async function call<T>(path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api/${path}`, body === undefined ? undefined : {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new ApiError('network');
  }
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) throw new ApiError(data?.error ?? 'server_error');
  return data as T;
}

export interface BookingRequest {
  serviceId: string;
  optionId: string;
  wispy: boolean;
  date: string;
  time: string;
}

export interface BookingResult {
  appointment: Appointment;
  emailSent: boolean;
}

type Identity = { email: string; phone: string };

export const api = {
  availability: () => call<{ settings: Settings; busy: Busy[] }>('availability'),
  startPayment: (b: BookingRequest & Identity & { name: string; notes: string; lang: string }) =>
    call<{ clientSecret: string; depositAmount: number }>('create-payment-intent', b),
  confirmBooking: (paymentIntentId: string) => call<BookingResult>('confirm-booking', { paymentIntentId }),
  lookup: (who: Identity) => call<{ appointments: Appointment[] }>('manage-booking', { action: 'lookup', ...who }),
  cancel: (who: Identity, id: string) => call<{ ok: true }>('manage-booking', { action: 'cancel', id, ...who }),
  reschedule: (who: Identity, id: string, b: BookingRequest) =>
    call<BookingResult>('manage-booking', { action: 'reschedule', id, ...who, ...b }),
  reviews: () => call<{ reviews: Review[] }>('reviews'),
  submitReview: (r: { name: string; rating: number; text: string; service: string; website: string }) =>
    call<{ ok: true }>('reviews', r),
};

export const errorCode = (err: unknown) => (err instanceof ApiError ? err.message : 'server_error');
