import React from 'react';

/** Title and intro text used at the top of each section. */
export function SectionHeading({ title, subtitle, isDarkMode }: { title: string; subtitle: string; isDarkMode: boolean }) {
  return (
    <div className="text-center space-y-3 max-w-xl mx-auto">
      <h2 className={`font-serif text-3xl sm:text-4xl tracking-tight font-medium ${isDarkMode ? 'text-stone-50' : 'text-stone-900'}`}>{title}</h2>
      <p className={`text-sm sm:text-base leading-relaxed ${isDarkMode ? 'text-stone-400' : 'text-stone-500'}`}>{subtitle}</p>
    </div>
  );
}
