import React from 'react';
import { useLanguage } from '../i18n/LanguageContext';

export default function Policies({ isDarkMode }: { isDarkMode: boolean }) {
  const p = useLanguage().t.policies;
  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <h2 className="font-serif text-2xl sm:text-3xl font-medium text-center mb-6">{p.title}</h2>
      {[{ title: p.bookingTitle, items: p.booking }, { title: p.privacyTitle, items: p.privacy }].map(({ title, items }) => (
        <details key={title} className={`rounded-xl border px-5 py-4 ${isDarkMode ? 'bg-stone-950 border-stone-800' : 'bg-white border-stone-200'}`}>
          <summary className="font-serif font-semibold cursor-pointer">{title}</summary>
          <ul className={`mt-3 space-y-2 list-disc pl-5 text-sm font-light leading-relaxed ${isDarkMode ? 'text-stone-300' : 'text-stone-600'}`}>
            {items.map((line) => <li key={line}>{line}</li>)}
          </ul>
        </details>
      ))}
    </div>
  );
}
