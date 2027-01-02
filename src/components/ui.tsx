import React from 'react';

/** Badge, title and intro text used at the top of each section. */
export function SectionHeading({ badge, title, subtitle, isDarkMode }: { badge: string; title: string; subtitle: string; isDarkMode: boolean }) {
  return (
    <div className="text-center space-y-3 max-w-xl mx-auto">
      <span className={`inline-block text-xs font-mono font-medium tracking-widest uppercase px-3 py-1 rounded-full border ${
        isDarkMode ? 'bg-pink-950/40 border-pink-900/30 text-pink-400' : 'bg-pink-50 border-pink-200/40 text-pink-700'
      }`}>
        {badge}
      </span>
      <h2 className={`font-serif text-3xl sm:text-4xl tracking-tight font-medium ${isDarkMode ? 'text-stone-50' : 'text-stone-900'}`}>{title}</h2>
      <p className={`text-sm font-light leading-relaxed ${isDarkMode ? 'text-stone-400' : 'text-stone-500'}`}>{subtitle}</p>
    </div>
  );
}
