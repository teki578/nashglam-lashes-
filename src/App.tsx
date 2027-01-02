/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { Check, CheckCircle2, Clock, Instagram, MapPin, Sparkles } from 'lucide-react';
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
  const [isManagingAppointment, setIsManagingAppointment] = useState(false);
  const [reschedulingAppointment, setReschedulingAppointment] = useState<Appointment | null>(null);

  const handleBookService = (serviceId: string) => {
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
      
      {/* 1. BRAND HEADER */}
      <Header greeting={greeting} onScrollTo={scrollTo} isDarkMode={isDarkMode} onToggleDarkMode={() => setIsDarkMode(!isDarkMode)} />

      <main className={`flex-1 ${isDarkMode ? 'bg-stone-900 text-stone-100' : 'bg-stone-50 text-stone-900'}`}>  
        {showAdmin && (
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
            <Suspense fallback={null}>
              <AdminPanel isDarkMode={isDarkMode} onClose={closeAdmin} onThemeChange={setTheme} />
            </Suspense>
          </section>
        )}

        {/* 2. MAJESTIC HERO SHOWCASE VIEW */}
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
             
             <div className="pt-8 text-[10px] uppercase tracking-[0.3em] font-mono text-stone-400/80 flex flex-col items-center space-y-2">
               <span>{hero.scrollLabel}</span>
               <div className="w-[1px] h-8 bg-stone-400/50" />
             </div>
          </div>
        </section>

        {/* 3. SERVICES AND PRICES */}
        <section id="services" className="scroll-mt-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
          <ServicesMenu isDarkMode={isDarkMode} onBook={handleBookService} />
        </section>

        {/* 3.5 GALLERY */}
        <section id="gallery" className="scroll-mt-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-10">
          <Gallery isDarkMode={isDarkMode} />
        </section>

        {/* 4. LASH CARE & HYGIENE SHOP (RESETS THE BESPOKE CATALOG AND SELLS CLEANING KIT) */}
        <section id="catalog" className="scroll-mt-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 space-y-12">
             <div className="text-center space-y-2 max-w-xl mx-auto">
             <span className={`text-xs font-mono font-medium tracking-widest uppercase px-3 py-1 rounded-full border ${
              isDarkMode ? 'bg-pink-950/40 border-pink-900/30 text-pink-400' : 'bg-pink-50 border-pink-200/40 text-pink-700'
            }`}>
              {cat.badge}
            </span>
            <h2 className={`font-serif text-3xl sm:text-4xl tracking-tight font-medium ${isDarkMode ? 'text-stone-50' : 'text-stone-900'}`}>
              {cat.title}
            </h2>
            <p className={`font-sans text-xs sm:text-sm font-light leading-relaxed ${isDarkMode ? 'text-stone-400' : 'text-stone-500'}`}>
              {cat.subtitle}
            </p>
          </div>

          {/* Interactive purchasing box for Clean Kit product */}
          <div className={`rounded-3xl border overflow-hidden shadow-sm hover:shadow-md transition-all max-w-4xl mx-auto ${
            isDarkMode ? 'bg-stone-900 border-stone-800' : 'bg-white border-stone-200'
          }`}>
            <div className="grid grid-cols-1 md:grid-cols-2">
              
              {/* Product Visual */}
              <div className="relative bg-stone-100 aspect-square md:aspect-auto min-h-[350px]">
                <img
                  src={cleanKitImg}
                  alt={cat.productName}
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
                
                <div className="absolute top-4 left-4 bg-pink-600 text-white text-[9px] uppercase font-mono tracking-widest font-bold py-1 px-3 rounded-full shadow-sm">
                  {cat.bestSeller}
                </div>

                <div className="absolute bottom-4 right-4 bg-black/60 text-white text-[10px] uppercase font-mono tracking-widest py-1 px-3 rounded-md backdrop-blur-xs">
                  {cat.formula}
                </div>
              </div>

              {/* Purchase Details & Selections Form */}
              <div className="p-8 flex flex-col justify-between space-y-6">
                <div className="space-y-4">
                  
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-pink-500">{cat.retentionMaximizer}</span>
                      <h3 className={`font-serif text-2xl font-semibold leading-tight mt-1 ${isDarkMode ? 'text-stone-100' : 'text-stone-900'}`}>
                        {cat.productName}
                      </h3>
                    </div>
                    <span className="text-2xl font-serif font-black text-pink-600 block pl-3">
                      {showMoney(CLEAN_KIT_PRICE, lang)}
                    </span>
                  </div>

                  <p className={`text-xs sm:text-sm leading-relaxed font-sans font-light ${isDarkMode ? 'text-stone-400' : 'text-stone-500'}`}>
                    {cat.description}
                  </p>

                  {/* Benefits checklist */}
                  <div className={`space-y-2 p-4 rounded-xl border ${
                    isDarkMode ? 'bg-stone-950/60 border-stone-800' : 'bg-stone-50 border-stone-100'
                  }`}>
                    <span className="text-[9px] font-mono font-bold text-stone-400 uppercase tracking-widest block">{cat.inclusionsLabel}</span>
                    <div className="grid grid-cols-1 gap-2.5 mt-1.5">
                      {cat.benefits.map((benefit, idx) => (
                        <div key={idx} className={`flex items-start text-xs ${isDarkMode ? 'text-stone-300' : 'text-stone-600'}`}>
                          <Check className="w-3.5 h-3.5 text-pink-500 mr-2 mt-0.5 shrink-0" />
                          <span className="font-light">{benefit}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                </div>

                {/* In-Studio Only Message */}
                <div className={`flex items-center gap-4 pt-4 border-t ${
                  isDarkMode ? 'border-stone-800' : 'border-stone-100'
                }`}>
                  <div className={`w-full py-4 px-6 rounded-xl border text-xs font-sans font-bold tracking-widest text-center uppercase flex flex-col items-center justify-center space-y-1.5 ${
                    isDarkMode 
                      ? 'bg-stone-900/50 border-stone-800 text-stone-300' 
                      : 'bg-stone-50 border-stone-200 text-stone-500'
                  }`}>
                    <span className="flex items-center space-x-2">
                      <Sparkles className="w-4 h-4 text-pink-500" />
                      <span>{cat.inStudio}</span>
                    </span>
                    <span className="text-[10px] font-mono font-normal normal-case opacity-70">
                      {cat.inStudioNote}
                    </span>
                  </div>
                </div>

              </div>

            </div>
          </div>
        </section>

        {/* 5. SECURE LUXURY ONLINE BOOKING SCHEDULE */}
        <section id="booking" className="scroll-mt-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          {isManagingAppointment ? (
            <ManageAppointment
              isDarkMode={isDarkMode}
              onBackToBooking={() => setIsManagingAppointment(false)}
              onCancelled={loadAvailability}
              onRescheduleStart={(app) => {
                setReschedulingAppointment(app);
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
                  className="text-xs font-bold tracking-widest text-pink-500 uppercase hover:text-pink-600 transition-colors border-b border-pink-500/30 pb-0.5 cursor-pointer"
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
                onSelectProduct={setSelectedBookingProduct}
                reschedulingAppointment={reschedulingAppointment}
                onRescheduleDone={() => setReschedulingAppointment(null)}
                isDarkMode={isDarkMode}
              />
            </>
          )}
        </section>

        {/* 5.5 CLIENT REVIEWS & SUBMISSION FEEDBACK */}
        <section id="reviews" className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 border-t border-b scroll-mt-20 transition-colors ${
          isDarkMode ? 'bg-stone-900/20 border-stone-800/60' : 'bg-stone-100/40 border-stone-200/50'
        }`}>
          <ClientReviews isDarkMode={isDarkMode} />
        </section>

        {/* 6. FAQS maintainer and guidelines */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <BeautyFaqs isDarkMode={isDarkMode} />
        </section>

        <section id="policies" className="scroll-mt-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
          <Policies isDarkMode={isDarkMode} />
        </section>

        </main>

      {/* 7. HIGHLY REFINED LUXURY FOOTER - NO AI LABELS */}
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
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 pt-8 border-t border-stone-800 text-center text-[10px] text-stone-500">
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
