/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Sparkles, Menu, X, Sun, Moon } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';

interface HeaderProps {
  greeting: string; // seasonal message, empty for the normal look
  onScrollTo: (elementId: string) => void;
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
}

export default function Header({ greeting, onScrollTo, isDarkMode, onToggleDarkMode }: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const { lang, setLang, t } = useLanguage();
  const h = t.header;
  const links = [
    { id: 'services', label: h.navServices },
    { id: 'gallery', label: h.navGallery },
    { id: 'catalog', label: h.navShop },
    { id: 'reviews', label: h.navReviews },
  ];

  return (
    <>
      <header className={`sticky top-0 z-40 backdrop-blur-md border-b transition-colors duration-300 ${
        isDarkMode 
          ? 'bg-stone-950/95 border-stone-800/80 text-stone-100' 
          : 'bg-stone-50/95 border-stone-200/60 text-stone-900 shadow-xs'
      }`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-20">
            
            {/* Brand Logo */}
            <div className="flex items-center space-x-2">
              <span className={`font-serif text-base sm:text-2xl tracking-wide sm:tracking-widest whitespace-nowrap font-medium transition-colors ${
                isDarkMode ? 'text-stone-100' : 'text-stone-900'
              }`}>
                {h.brand} <span className="font-light italic text-pink-500">{h.brandAccent}</span>
              </span>
            </div>

            {/* Navigation */}
            <nav className={`hidden lg:flex items-center space-x-8 font-sans text-xs tracking-widest font-medium transition-colors ${
              isDarkMode ? 'text-stone-300' : 'text-stone-600'
            }`}>
              {links.map((l) => (
                <button key={l.id} onClick={() => onScrollTo(l.id)} className="hover:text-pink-500 transition-colors cursor-pointer">{l.label}</button>
              ))}
            </nav>

            {/* Actions */}
            <div className="flex items-center space-x-2 sm:space-x-3">

              {/* EN / FR language toggle */}
              <div className={`flex items-center rounded-full border overflow-hidden text-xs font-mono font-bold tracking-widest transition-colors ${
                isDarkMode ? 'border-stone-800 bg-stone-900' : 'border-stone-200 bg-white'
              }`}>
                <button
                  type="button"
                  onClick={() => setLang('en')}
                  className={`px-2 sm:px-3 py-1.5 transition-colors cursor-pointer ${
                    lang === 'en'
                      ? 'bg-pink-600 text-white'
                      : isDarkMode ? 'text-stone-400 hover:text-stone-200' : 'text-stone-500 hover:text-stone-800'
                  }`}
                  aria-label="Switch to English"
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => setLang('fr')}
                  className={`px-2 sm:px-3 py-1.5 transition-colors cursor-pointer ${
                    lang === 'fr'
                      ? 'bg-pink-600 text-white'
                      : isDarkMode ? 'text-stone-400 hover:text-stone-200' : 'text-stone-500 hover:text-stone-800'
                  }`}
                  aria-label="Passer en français"
                >
                  FR
                </button>
              </div>

              {/* Dark / Light toggle */}
              <button
                type="button"
                onClick={onToggleDarkMode}
                className={`p-2.5 rounded-full border transition-all cursor-pointer ${
                  isDarkMode 
                    ? 'bg-stone-900 border-stone-800 text-pink-500 hover:text-pink-400 hover:bg-stone-800' 
                    : 'bg-white border-stone-200 text-stone-700 hover:bg-stone-150 hover:border-stone-300'
                }`}
                title={isDarkMode ? h.toggleLight : h.toggleDark}
                aria-label="Toggle Theme Mode"
              >
                {isDarkMode ? <Sun className="w-4.5 h-4.5" /> : <Moon className="w-4.5 h-4.5" />}
              </button>

              {/* Book Now */}
              <button
                onClick={() => onScrollTo('booking')}
                className={`hidden sm:inline-flex items-center justify-center px-5 py-2.5 rounded-full border border-transparent text-xs font-sans font-semibold tracking-widest text-[#f5f5f4] hover:bg-pink-700 hover:text-stone-50 hover:shadow-md transition-all active:scale-95 cursor-pointer ${
                  isDarkMode ? 'bg-pink-600 hover:bg-pink-500' : 'bg-stone-900 hover:bg-pink-700'
                }`}
              >
                {h.bookNow}
              </button>

              {/* Mobile menu */}
              <button
                type="button"
                onClick={() => setMenuOpen(!menuOpen)}
                aria-label={h.menu}
                aria-expanded={menuOpen}
                className="lg:hidden p-2 cursor-pointer"
              >
                {menuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>

            </div>
          </div>
        </div>
        {menuOpen && (
          <nav className={`lg:hidden border-t px-4 py-2 ${isDarkMode ? 'border-stone-800' : 'border-stone-200'}`}>
            {[...links, { id: 'booking', label: h.navReserve }].map((l) => (
              <button
                key={l.id}
                onClick={() => { setMenuOpen(false); onScrollTo(l.id); }}
                className="block w-full py-3.5 text-left text-sm font-medium tracking-widest hover:text-pink-500 cursor-pointer"
              >
                {l.label}
              </button>
            ))}
          </nav>
        )}
      </header>

      {/* Marquee banner */}
      <div className={`w-full overflow-hidden text-xs uppercase tracking-wider font-semibold py-2.5 transition-colors duration-300 ${
        isDarkMode 
          ? 'bg-stone-900 border-b border-stone-800 text-pink-400' 
          : 'bg-stone-900 border-b border-stone-900 text-stone-100'
      }`}>
        <div className="flex whitespace-nowrap">
          <div className="animate-marquee flex items-center space-x-12 sm:space-x-16">
            <span className="flex items-center gap-1.5 font-mono shrink-0">
              <Sparkles className="w-3.5 h-3.5 animate-pulse text-pink-500" />
              {greeting || h.marquee1}
            </span>
            <span className="flex items-center gap-1.5 font-mono shrink-0">
              <Sparkles className="w-3.5 h-3.5 animate-pulse text-pink-500" />
              {h.marquee2}
            </span>
            {/* Duplicate for seamless loop */}
            <span className="flex items-center gap-1.5 font-mono shrink-0">
              <Sparkles className="w-3.5 h-3.5 animate-pulse text-pink-500" />
              {greeting || h.marquee1}
            </span>
            <span className="flex items-center gap-1.5 font-mono shrink-0">
              <Sparkles className="w-3.5 h-3.5 animate-pulse text-pink-500" />
              {h.marquee2}
            </span>
          </div>
        </div>
      </div>
    </>
  );
}
