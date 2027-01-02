import React from 'react';
import { Clock } from 'lucide-react';
import { SERVICES } from '../../shared/catalog.js';
import { showMoney } from '../format';
import { useLanguage } from '../i18n/LanguageContext';
import { SectionHeading } from './ui';

export default function ServicesMenu({ isDarkMode, onBook }: { isDarkMode: boolean; onBook: (serviceId: string) => void }) {
  const { t, lang } = useLanguage();
  const s = t.services;
  return (
    <div className="space-y-12">
      <SectionHeading badge={s.badge} title={s.title} subtitle={s.subtitle} isDarkMode={isDarkMode} />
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
              <p className={`mt-4 text-sm font-light leading-relaxed ${isDarkMode ? 'text-stone-400' : 'text-stone-600'}`}>{item.description}</p>
              <div className="mt-auto pt-6">
                <p className="flex items-baseline justify-between">
                  <span className="text-sm">{s.from}</span>
                  <span className="font-serif text-3xl font-bold text-pink-500">{showMoney(full.price, lang)}</span>
                </p>
                <h4 className="mt-4 mb-1 text-[10px] font-mono font-bold tracking-widest text-stone-500">{s.refills}</h4>
                <dl className={`text-sm divide-y ${isDarkMode ? 'divide-stone-800' : 'divide-stone-100'}`}>
                  {refills.map((r) => (
                    <div key={r.id} className="flex justify-between py-1.5">
                      <dt className={isDarkMode ? 'text-stone-400' : 'text-stone-600'}>{s.options[r.id as keyof typeof s.options]}</dt>
                      <dd className="font-medium">{showMoney(r.price, lang)}</dd>
                    </div>
                  ))}
                </dl>
                <button
                  type="button"
                  onClick={() => onBook(service.id)}
                  className="mt-5 w-full rounded-xl bg-pink-600 py-3 text-xs font-bold tracking-widest text-white transition-colors hover:bg-pink-700 cursor-pointer"
                >
                  {s.book}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
