import React from 'react';
import { Clock } from 'lucide-react';
import { SERVICES } from '../../shared/catalog.js';
import { showMoney } from '../format';
import { useLanguage } from '../i18n/LanguageContext';
import { SectionHeading } from './ui';

export default function ServicesMenu({ isDarkMode, onBook }: { isDarkMode: boolean; onBook: (serviceId: string, optionId: string) => void }) {
  const { t, lang } = useLanguage();
  const s = t.services;
  return (
    <div className="space-y-8">
      <SectionHeading title={s.title} subtitle={s.subtitle} isDarkMode={isDarkMode} />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {SERVICES.map((service) => {
          const [full, ...refills] = service.options;
          const item = s.items[service.id as keyof typeof s.items];
          return (
            <article key={service.id} className={`flex flex-col rounded-2xl border p-6 ${
              isDarkMode ? 'bg-stone-950/60 border-stone-800' : 'bg-white border-stone-200'
            }`}>
              <h3 className="font-serif text-2xl font-semibold">{item.name}</h3>
              <p className="mt-1 flex items-center gap-1.5 text-xs text-stone-500">
                <Clock className="w-3.5 h-3.5" aria-hidden /> {service.durationMin} {t.booking.mins}
              </p>
              <p className={`mt-3 text-sm leading-relaxed ${isDarkMode ? 'text-stone-400' : 'text-stone-600'}`}>{item.description}</p>
              <div className="mt-auto pt-4">
                <p className="flex items-baseline justify-between">
                  <span className="text-sm">{s.from}</span>
                  <span className="font-serif text-3xl font-bold text-pink-500">{showMoney(full.price, lang)}</span>
                </p>
                <button
                  type="button"
                  onClick={() => onBook(service.id, full.id)}
                  className="mt-4 w-full rounded-xl bg-pink-600 py-3 text-sm font-bold text-white transition-colors hover:bg-pink-700 cursor-pointer"
                >
                  {s.book}
                </button>
                <details className="mt-3 text-sm">
                  <summary className="cursor-pointer py-2 font-semibold">{s.refillsFrom(showMoney(refills[0].price, lang))}</summary>
                  <ul className={`divide-y ${isDarkMode ? 'divide-stone-800' : 'divide-stone-200'}`}>
                    {refills.map((r) => (
                      <li key={r.id}>
                        <button type="button" onClick={() => onBook(service.id, r.id)} className="w-full flex justify-between py-2.5 cursor-pointer hover:text-pink-500">
                          <span>{s.optionLabels[r.id as keyof typeof s.optionLabels]}</span>
                          <span className="font-semibold">{showMoney(r.price, lang)}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </details>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
