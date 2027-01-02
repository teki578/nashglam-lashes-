import React from 'react';
import { showMoney } from '../format';
import { useLanguage } from '../i18n/LanguageContext';

interface Props {
  label: string; // e.g. "Volume – 2 Weeks Refill"
  total: number;
  deposit: number;
  depositPaid?: boolean;
  isDarkMode: boolean;
}

/** Total, deposit and what is left to pay. Shown at every step so there are no surprises. */
export default function PriceSummary({ label, total, deposit, depositPaid = false, isDarkMode }: Props) {
  const { t, lang } = useLanguage();
  const b = t.booking;
  return (
    <dl className={`rounded-xl border p-4 text-sm space-y-2 ${isDarkMode ? 'bg-stone-950 border-stone-800' : 'bg-white border-stone-200'}`}>
      <div className="flex justify-between gap-4">
        <dt className="font-semibold">{label}</dt>
        <dd className="font-semibold whitespace-nowrap">{showMoney(total, lang)}</dd>
      </div>
      <div className={`flex justify-between gap-4 ${isDarkMode ? 'text-stone-400' : 'text-stone-600'}`}>
        <dt>{depositPaid ? b.depositPaid : b.depositNow}</dt>
        <dd className="whitespace-nowrap">−{showMoney(deposit, lang)}</dd>
      </div>
      <div className={`flex items-baseline justify-between gap-4 border-t pt-2 ${isDarkMode ? 'border-stone-800' : 'border-stone-200'}`}>
        <dt className="font-semibold">{b.leftToPay}</dt>
        <dd className="text-xl font-bold text-pink-500 whitespace-nowrap">{showMoney(Math.max(0, total - deposit), lang)}</dd>
      </div>
    </dl>
  );
}
