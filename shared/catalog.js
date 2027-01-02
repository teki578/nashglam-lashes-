// Single source of truth for services and prices, used by the website AND the
// server. The server always recalculates prices from this file, so a price
// changed in the browser is never trusted.

export const WISPY_PRICE = 5;

/** @param {number[]} prices */
const options = ([full, w1, w2, w3, w4]) => [
  { id: 'full', label: 'Full Set', price: full },
  { id: 'refill_1w', label: '1 Week Refill', price: w1 },
  { id: 'refill_2w', label: '2 Weeks Refill', price: w2 },
  { id: 'refill_3w', label: '3 Weeks Refill', price: w3 },
  { id: 'refill_4w', label: '4 Weeks Refill', price: w4 },
];

export const SERVICES = [
  { id: 'lash_classic', name: 'Classic', durationMin: 110, options: options([90, 45, 55, 70, 80]) },
  { id: 'lash_hybrid', name: 'Hybrid', durationMin: 130, options: options([95, 50, 65, 75, 85]) },
  { id: 'lash_wetset', name: 'Wet Set', durationMin: 130, options: options([95, 50, 65, 75, 85]) },
  { id: 'lash_volume', name: 'Volume', durationMin: 150, options: options([105, 55, 70, 85, 95]) },
];

/**
 * Returns null when the service or option does not exist.
 * @param {string} serviceId
 * @param {string} optionId
 * @param {boolean} wispy
 */
export function quote(serviceId, optionId, wispy) {
  const service = SERVICES.find((s) => s.id === serviceId);
  const option = service?.options.find((o) => o.id === optionId);
  if (!service || !option) return null;
  return { service, option, total: option.price + (wispy ? WISPY_PRICE : 0) };
}
