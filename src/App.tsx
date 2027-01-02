/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Clock, Instagram, MapPin, Sparkles } from 'lucide-react';
import { DEFAULT_SETTINGS, type Busy, type Settings } from '../shared/schedule.js';
import { normalizeTheme, type ThemeId } from '../shared/themes.js';
import { api, errorCode } from './api';
import BeautyFaqs from './components/BeautyFaqs';
import BookingForm from './components/BookingForm';
import ClientReviews from './components/ClientReviews';
import Gallery, { INSTAGRAM_URL } from './components/Gallery';
import Header from './components/Header';
import ManageAppointment from './components/ManageAppointment';
import Policies from './components/Policies';
import ServicesMenu from './components/ServicesMenu';
import ThemeDecorations from './components/ThemeDecorations';
import { LASH_PRODUCTS } from './data';
import { hoursLines, showMoney } from './format';
import { useLanguage } from './i18n/LanguageContext';
import { Appointment, LashProduct } from './types';
import cleanKitImg from './assets/images/lash_clean_kit_new.webp';

const AdminPanel = lazy(() => import('./components/AdminPanel'));

const CLEAN_KIT_PRICE = 20;

// Remembered so a returning visitor does not see the normal colours flash first.
const THEME_KEY = 'nashglam-theme';
const savedTheme = () => {
  try { return normalizeTheme(localStorage.getItem(THEME_KEY)); } catch { return 'normal'; }
};

const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });

export default function App() {
  const { t, lang } = useLanguage();
  const hero = t.hero;
  const cat = t.catalog;
  const foot = t.footer;

  const [isDarkMode, setIsDarkMode] = useState(true);
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDarkMode);
  }, [isDarkMode]);

  const [theme, setTheme] = useState<ThemeId>(savedTheme);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem(THEME_KEY, theme); } catch { /* storage is blocked */ }
  }, [theme]);
  const greeting = t.greetings[theme];

  // Opening hours and taken times
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [busy, setBusy] = useState<Busy[] | null>(null);
  const [availabilityCode, setAvailabilityCode] = useState<string | null>(null);
  const loadAvailability = useCallback(async () => {
    try {
      const data = await api.availability();
      setSettings(data.settings);
      setBusy(data.busy);
      setTheme(normalizeTheme(data.theme));
      setAvailabilityCode(null);
    } catch (err) {
      setAvailabilityCode(errorCode(err));
    }
  }, []);
  useEffect(() => {
    loadAvailability();
  }, [loadAvailability]);

  const [selectedBookingProduct, setSelectedBookingProduct] = useState<LashProduct | null>(null);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [isManagingAppointment, setIsManagingAppointment] = useState(false);
  const [reschedulingAppointment, setReschedulingAppointment] = useState<Appointment | null>(null);

  const handleBookService = (serviceId: string, optionId: string) => {
    setSelectedOptionId(optionId);
    setSelectedBookingProduct(LASH_PRODUCTS.find((p) => p.id === serviceId) ?? null);
    setIsManagingAppointment(false);
    scrollTo('booking');
  };

  // The owner opens the admin area at /#admin, or by clicking the copyright line 3 times.
  const [showAdmin, setShowAdmin] = useState(() => window.location.hash === '#admin');
  const [adminClicks, setAdminClicks] = useState(0);
  useEffect(() => {
    const onHash = () => window.location.hash === '#admin' && setShowAdmin(true);
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  useEffect(() => {
    if (adminClicks >= 3) {
      setShowAdmin((s) => !s);
      setAdminClicks(0);
    }
    if (!adminClicks) return;
    const timer = setTimeout(() => setAdminClicks(0), 1000);
    return () => clearTimeout(timer);
  }, [adminClicks]);
  const closeAdmin = () => {
    setShowAdmin(false);
    if (window.location.hash === '#admin') history.replaceState(null, '', window.location.pathname);
  };

  return (
    <div className={`min-h-screen font-sans antialiased selection:bg-pink-200 selection:text-pink-900 transition-colors duration-300 ${
      isDarkMode ? 'bg-stone-950 text-stone-200' : 'bg-stone-50 text-stone-800'
    }`}>
      
      {/* BRAND HEADER */}
      <Header greeting={greeting} onScrollTo={scrollTo} isDarkMode={isDarkMode} onToggleDarkMode={() => setIsDarkMode(!isDarkMode)} />

      <main className={`flex-1 ${isDarkMode ? 'bg-stone-900 text-stone-100' : 'bg-stone-50 text-stone-900'}`}>  
        {showAdmin && (
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
            <Suspense fallback={null}>
              <AdminPanel isDarkMode={isDarkMode} onClose={closeAdmin} onThemeChange={setTheme} />
            </Suspense>
          </section>
        )}

        {/* MAJESTIC HERO SHOWCASE VIEW */}
        <section id="hero" className="relative w-full min-h-[85vh] flex items-center justify-center overflow-hidden bg-stone-950">
          {/* Background Carousel */}
          <div className="absolute inset-0 z-0 flex">
             <video
               src="/hero_video.mp4"
               poster="/hero_poster.jpg"
               aria-hidden="true"
               autoPlay
               loop
               muted
               playsInline
               className="w-full h-full object-cover absolute inset-0"
             />
             {/* Dark overlay for text readability */}
             <div className="absolute inset-0 bg-stone-950/60 z-10" />
          </div>
          
          <ThemeDecorations theme={theme} />

          {/* Foreground Text Elements */}
          <div className="relative z-20 w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center flex flex-col items-center justify-center space-y-8">
             
             {/* Premium tag */}
             <div className="inline-flex items-center justify-center space-x-2 py-1.5 px-4 rounded-full border border-stone-500/30 bg-stone-900/40 backdrop-blur-md text-xs font-mono font-medium tracking-widest text-stone-300 shadow-xl">
                <Sparkles className="w-3.5 h-3.5 text-stone-400" />
                <span className="uppercase">{greeting || hero.tag}</span>
             </div>
             
             {/* Grand Title */}
             <div className="space-y-4 max-w-3xl">
                <h1 className="font-serif text-5xl sm:text-6xl md:text-8xl tracking-tight text-white font-normal leading-[1.1] drop-shadow-2xl">
                  {hero.title} <span className="text-pink-300 italic font-light">{hero.titleAccent}</span>
                </h1>
                <p className="font-sans text-base sm:text-lg text-stone-300 font-light max-w-xl mx-auto leading-relaxed drop-shadow-md">
                  {hero.subtitle}
                </p>
             </div>

             {/* Call to Actions */}
             <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-6 w-full sm:w-auto">
                <button
                  onClick={() => scrollTo('booking')}
                  className="w-full sm:w-auto px-10 py-4 rounded-full text-xs font-bold font-sans tracking-widest transition-all cursor-pointer bg-stone-100 text-stone-950 hover:bg-white hover:scale-105 shadow-xl border border-transparent"
                >
                  {hero.ctaPrimary}
                </button>
                <button
                  onClick={() => scrollTo('services')}
                  className="w-full sm:w-auto px-10 py-4 rounded-full text-xs font-bold font-sans tracking-widest transition-all cursor-pointer border border-stone-400 text-stone-100 bg-stone-900/30 backdrop-blur-md hover:bg-stone-800/50 hover:border-stone-300"
                >
                  {hero.ctaSecondary}
                </button>
             </div>
             
             <div className="pt-8 text-xs uppercase tracking-[0.3em] font-mono text-stone-400/80 flex flex-col items-center space-y-2">
               <span>{hero.scrollLabel}</span>
               <div className="w-[1px] h-8 bg-stone-400/50" />
             </div>
          </div>
        </section>

        {/* SERVICES AND PRICES */}
        <section id="services" className="scroll-mt-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-20">
          <ServicesMenu isDarkMode={isDarkMode} onBook={handleBookService} />
        </section>

        {/* BOOKING */}
        <section id="booking" className="scroll-mt-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          {isManagingAppointment ? (
            <ManageAppointment
              isDarkMode={isDarkMode}
              onBackToBooking={() => setIsManagingAppointment(false)}
              onCancelled={loadAvailability}
              onRescheduleStart={(app) => {
                setReschedulingAppointment(app);
                setSelectedOptionId(app.selectedServiceOption?.id ?? null);
                setIsManagingAppointment(false);
              }}
            />
          ) : (
            <>
              <div className="flex justify-end mb-4">
                <button
                  onClick={() => {
                    setReschedulingAppointment(null);
                    setIsManagingAppointment(true);
                  }}
                  className="text-sm font-semibold text-pink-500 underline underline-offset-4 hover:text-pink-600 cursor-pointer"
                >
                  {t.booking.manageLink}
                </button>
              </div>
              <BookingForm
                settings={settings}
                busy={busy}
                availabilityError={availabilityCode && (t.errors[availabilityCode as keyof typeof t.errors] ?? `${t.errors.server_error} (${availabilityCode})`)}
                onBookingsChanged={loadAvailability}
                selectedProduct={selectedBookingProduct}
                selectedOptionId={selectedOptionId}
                onSelectOption={setSelectedOptionId}
                onSelectProduct={setSelectedBookingProduct}
                reschedulingAppointment={reschedulingAppointment}
                onRescheduleDone={() => setReschedulingAppointment(null)}
                isDarkMode={isDarkMode}
              />
            </>
          )}
        </section>

        {/* 5 GALLERY */}
        <section id="gallery" className="scroll-mt-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <Gallery isDarkMode={isDarkMode} />
        </section>

        {/* 5 CLIENT REVIEWS & SUBMISSION FEEDBACK */}
        <section id="reviews" className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 border-t border-b scroll-mt-20 transition-colors ${
          isDarkMode ? 'bg-stone-900/20 border-stone-800/60' : 'bg-stone-100/40 border-stone-200/50'
        }`}>
          <ClientReviews isDarkMode={isDarkMode} />
        </section>

        {/* LASH CLEAN KIT, sold at the studio only */}
        <section id="catalog" className="scroll-mt-20 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
          <div className={`grid sm:grid-cols-[16rem_1fr] rounded-2xl border overflow-hidden ${isDarkMode ? 'bg-stone-950/60 border-stone-800' : 'bg-white border-stone-200'}`}>
            <img src={cleanKitImg} alt={cat.productName} loading="lazy" className="w-full h-56 sm:h-full object-cover" />
            <div className="p-6 space-y-3">
              <h2 className="flex items-baseline justify-between gap-4 font-serif text-2xl font-semibold">
                {cat.productName} <span className="text-pink-500">{showMoney(CLEAN_KIT_PRICE, lang)}</span>
              </h2>
              <p className={`text-sm leading-relaxed ${isDarkMode ? 'text-stone-300' : 'text-stone-600'}`}>{cat.description}</p>
              <p className="text-sm font-semibold">{cat.inStudio}</p>
            </div>
          </div>
        </section>

        {/* FAQS */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <BeautyFaqs isDarkMode={isDarkMode} />
        </section>

        <section id="policies" className="scroll-mt-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
          <Policies isDarkMode={isDarkMode} />
        </section>

        </main>

      {/* HIGHLY REFINED LUXURY FOOTER - NO AI LABELS */}
      <footer className="bg-stone-900 border-t border-stone-800 text-stone-300 py-16 font-sans">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-4 gap-10">
          
          {/* Brand Col */}
          <div className="space-y-4">
            <span className="font-serif text-xl tracking-widest text-stone-50 font-bold">
              NASHGLAM <span className="font-light italic text-pink-500">LASHES</span>
            </span>
            <p className="text-xs text-stone-400 font-light leading-relaxed">
              {foot.tagline}
            </p>
            <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 pt-2 text-xs hover:text-pink-500 transition-colors">
              <Instagram className="w-4 h-4" aria-hidden /> {foot.contact}
            </a>
          </div>

          {/* Location Col */}
          <div className="space-y-4">
            <h4 className="text-xs uppercase font-mono tracking-widest font-semibold text-stone-200">
              {foot.studioLocation}
            </h4>
            <div className="space-y-2 text-xs text-stone-400">
              <div className="flex items-start space-x-2">
                <MapPin className="w-4 h-4 text-pink-500 shrink-0 mt-0.5" />
                <span>
                  {foot.locationText} <br />
                  {foot.locationCity}
                </span>
              </div>
            </div>
          </div>

          {/* Operating hours Col */}
          <div className="space-y-4">
            <h4 className="text-xs uppercase font-mono tracking-widest font-semibold text-stone-200">
              {foot.hours}
            </h4>
            <div className="space-y-2 text-xs text-stone-400">
              <div className="flex items-start space-x-2">
                <Clock className="w-4 h-4 text-pink-500 shrink-0 mt-0.5" />
                <div>
                  {hoursLines(settings, lang, foot.closed).map((line) => <div key={line}>{line}</div>)}
                </div>
              </div>
            </div>
          </div>

          {/* Safe hygiene certification logos */}
          <div className="space-y-4">
            <h4 className="text-xs uppercase font-mono tracking-widest font-semibold text-stone-200">
              {foot.safety}
            </h4>
            <div className="space-y-3">
              <div className="flex items-center space-x-2 text-xs text-stone-400">
                <CheckCircle2 className="w-4 h-4 text-pink-500 shrink-0" />
                <span>{foot.cert1}</span>
              </div>
              <div className="flex items-center space-x-2 text-xs text-stone-400">
                <CheckCircle2 className="w-4 h-4 text-pink-500 shrink-0" />
                <span>{foot.cert2}</span>
              </div>
              <div className="flex items-center space-x-2 text-xs text-stone-400">
                <CheckCircle2 className="w-4 h-4 text-pink-500 shrink-0" />
                <span>{foot.cert3}</span>
              </div>
            </div>
          </div>

        </div>

        {/* Sub bottom credits */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 pt-8 border-t border-stone-800 text-center text-xs text-stone-500">
          <a href="#policies" className="inline-block mb-3 text-xs hover:text-pink-500 transition-colors">{t.policies.title}</a>
          <p
            onClick={() => setAdminClicks((n) => n + 1)}
            className="select-none"
          >
            {foot.copyright(new Date().getFullYear())}
          </p>
        </div>
      </footer>
    </div>
  );
}
