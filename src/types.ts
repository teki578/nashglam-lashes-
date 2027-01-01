/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export enum LashStyleType {
  CLASSIC = 'Classic',
  HYBRID = 'Hybrid',
  WET_SET = 'Wet Set',
  VOLUME = 'Volume',
}

export enum EyeShape {
  ALMOND = 'Almond',
  ROUND = 'Round',
  HOODED = 'Hooded',
  MONOLID = 'Monolid',
}

export enum LashVibe {
  NATURAL = 'Natural',
  WISPY = 'Flirty Wispy',
  CAT_EYE = 'Sultry Cat-Eye',
  DOLL_EYE = 'Open Doll-Eye',
}

export interface ServiceOption {
  id: string;
  label: string;
  price: number;
}

export interface LashProduct {
  id: string;
  name: string;
  price: number;
  type: LashStyleType;
  description: string;
  benefits: string[];
  fullDescription: string;
  curlOptions: string[];
  lengthOptions: string[]; // e.g. ["9mm", "10mm", "11mm", "12mm", "13mm"]
  thickness: string;
  durationMin: number;
  image: string;
  serviceOptions?: ServiceOption[];
}

/** A booking as the website and the admin dashboard see it. */
export interface Appointment {
  id: string;
  style: { id: string; name: string; durationMin: number };
  selectedServiceOption?: ServiceOption | null;
  wantsWispySet?: boolean;
  date: string; // "July 10, 2026"
  timeSlot: string; // "02:30 PM"
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  totalPrice: number;
  depositAmount?: number;
  notes?: string;
  address?: string | null;
  payTo?: string | null; // e-Transfer address, only while the deposit is awaited
  status?: 'awaiting-deposit' | 'confirmed' | 'cancelled' | 'no-show';
}

export interface Review {
  id: string;
  name: string;
  rating: number;
  text: string;
  service: string;
  createdAt: string;
  status?: 'pending' | 'approved';
}
