import type { Lang } from './i18n/translations';
import { labelToKey, parseTime, type Settings } from '../shared/schedule.js';

const locale = (lang: Lang) => (lang === 'fr' ? 'fr-CA' : 'en-CA');

/** "July 10, 2026" -> "10 juillet 2026" in French */
export function showDate(label: string, lang: Lang) {
  const key = labelToKey(label);
  if (lang === 'en' || !key) return label;
  return new Date(`${key}T12:00:00Z`).toLocaleDateString('fr-CA', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' });
}

/** "02:30 PM" -> "2:30 PM" / "14 h 30" */
export function showTime(time: string, lang: Lang) {
  const mins = parseTime(time);
  if (Number.isNaN(mins)) return time;
  if (lang === 'en') return time.replace(/^0/, '');
  return `${Math.floor(mins / 60)} h ${String(mins % 60).padStart(2, '0')}`;
}

export const showMoney = (amount: number, lang: Lang) =>
  new Intl.NumberFormat(locale(lang), { style: 'currency', currency: 'CAD', minimumFractionDigits: Number.isInteger(amount) ? 0 : 2 }).format(amount);

/** Groups neighbouring days that share the same hours, Monday first. */
export function hoursLines(settings: Settings, lang: Lang, closed: string) {
  const text = (d: number) => {
    const h = settings.weeklyHours[d];
    if (!h?.open) return closed;
    const clock = (v: string) => {
      const [hh, mm] = v.split(':').map(Number);
      return lang === 'fr'
        ? `${hh} h ${String(mm).padStart(2, '0')}`
        : `${hh % 12 || 12}:${String(mm).padStart(2, '0')} ${hh >= 12 ? 'PM' : 'AM'}`;
    };
    return `${clock(h.start)} – ${clock(h.end)}`;
  };
  const name = (d: number) => {
    const day = new Date(Date.UTC(2026, 1, 1 + d, 12)).toLocaleDateString(locale(lang), { weekday: 'short', timeZone: 'UTC' });
    return day.charAt(0).toUpperCase() + day.slice(1).replace('.', '');
  };
  const lines: { from: number; to: number; text: string }[] = [];
  for (const d of [1, 2, 3, 4, 5, 6, 0]) {
    const last = lines[lines.length - 1];
    if (last?.text === text(d)) last.to = d;
    else lines.push({ from: d, to: d, text: text(d) });
  }
  return lines.map((l) => `${name(l.from)}${l.from === l.to ? '' : ` – ${name(l.to)}`}: ${l.text}`);
}
