import React, { useState, useEffect } from 'react';
import { Star, MessageSquare, Send, Quote } from 'lucide-react';
import { api, errorCode } from '../api';
import { useLanguage } from '../i18n/LanguageContext';

import { Review } from '../types';

interface ClientReviewsProps {
  isDarkMode?: boolean;
}

export default function ClientReviews({ isDarkMode = false }: ClientReviewsProps) {
  const { t, lang } = useLanguage();
  const r = t.reviews;

  const [reviews, setReviews] = useState<Review[]>([]);
  const [name, setName] = useState('');
  const [rating, setRating] = useState(5);
  const [text, setText] = useState('');
  const [service, setService] = useState('Volume');
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const [website, setWebsite] = useState(''); // hidden from people, catches spam bots

  useEffect(() => {
    api.reviews().then((data) => setReviews(data.reviews)).catch((err) => console.error('Reviews:', err));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitted(false);

    if (!name.trim()) {
      setError(r.errorName);
      return;
    }
    if (text.trim().length < 10) {
      setError(r.errorText);
      return;
    }

    setSending(true);
    try {
      await api.submitReview({ name, rating, text, service, website });
      setName('');
      setText('');
      setRating(5);
      setSubmitted(true);
    } catch (err) {
      setError(t.errors[errorCode(err) as keyof typeof t.errors] ?? t.errors.server_error);
    } finally {
      setSending(false);
    }
  };

  const getAverageRating = () => {
    if (reviews.length === 0) return 0;
    const sum = reviews.reduce((acc, rev) => acc + rev.rating, 0);
    return (sum / reviews.length).toFixed(1);
  };

  return (
    <div className="space-y-12">
      <div className="text-center space-y-2 max-w-xl mx-auto">
        <span className={`text-xs font-mono font-medium tracking-widest uppercase px-3 py-1 rounded-full border ${
          isDarkMode ? 'bg-pink-950/40 border-pink-900/30 text-pink-400' : 'bg-pink-50 border-pink-200/40 text-pink-700'
        }`}>
          {r.badge}
        </span>
        <h2 className={`font-serif text-3xl sm:text-4xl tracking-tight font-medium ${isDarkMode ? 'text-stone-50' : 'text-stone-900'}`}>
          {r.title}
        </h2>
        <p className={`font-sans text-xs sm:text-sm font-light leading-relaxed ${isDarkMode ? 'text-stone-400' : 'text-stone-500'}`}>
          {r.subtitle}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Review Form */}
        <div className={`lg:col-span-5 p-6 sm:p-8 rounded-2xl space-y-6 border transition-all ${
          isDarkMode 
            ? 'bg-stone-900 border-stone-800 text-stone-100 shadow-stone-950/20' 
            : 'bg-stone-100 border-stone-200 text-stone-800'
        }`}>
          <div className="space-y-1.5">
            <h3 className={`font-serif text-xl font-medium tracking-tight flex items-center space-x-2 ${isDarkMode ? 'text-stone-50' : 'text-stone-900'}`}>
              <MessageSquare className="w-5 h-5 text-pink-500" />
              <span>{r.leaveReview}</span>
            </h3>
            <p className={`text-xs font-sans font-light ${isDarkMode ? 'text-stone-400' : 'text-stone-500'}`}>
              {r.leaveReviewDesc}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {submitted && (
              <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs p-3.5 rounded-xl leading-relaxed">
                {r.thankYou}
              </div>
            )}

            {error && (
              <div className="bg-rose-50 border border-rose-200 text-rose-800 text-xs p-3 rounded-xl">
                {error}
              </div>
            )}

            <input type="text" name="website" value={website} onChange={(e) => setWebsite(e.target.value)} tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px]" />

            {/* Name */}
            <div className="space-y-1.5">
              <label className={`text-[10px] font-bold tracking-widest uppercase block ${isDarkMode ? 'text-stone-400' : 'text-stone-500'}`}>
                {r.nameLabel}
              </label>
              <input
                type="text"
                maxLength={60}
                aria-label={r.nameLabel}
                placeholder={r.namePlaceholder}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={`w-full border rounded-xl py-3 px-4 text-xs font-sans outline-none focus:ring-1 focus:ring-pink-500 transition-all ${
                  isDarkMode 
                    ? 'bg-stone-950 border-stone-800 text-stone-100 placeholder-stone-600 focus:border-pink-500' 
                    : 'bg-white border-stone-200 text-stone-800 focus:border-pink-600'
                }`}
              />
            </div>

            {/* Star Rating */}
            <div className="space-y-1.5">
              <label className={`text-[10px] font-bold tracking-widest uppercase block ${isDarkMode ? 'text-stone-400' : 'text-stone-500'}`}>
                {r.starLabel}
              </label>
              <div className="flex items-center space-x-2">
                {[1, 2, 3, 4, 5].map((starValue) => (
                  <button
                    key={starValue}
                    type="button"
                    onClick={() => setRating(starValue)}
                    className="p-1 focus:outline-none transition-transform active:scale-95"
                    aria-label={`${starValue} / 5`}
                    aria-pressed={starValue === rating}
                  >
                    <Star
                      className={`w-6 h-6 ${
                        starValue <= rating
                          ? 'text-pink-500 fill-pink-400'
                          : isDarkMode ? 'text-stone-700 hover:text-pink-500' : 'text-stone-300 hover:text-pink-300'
                      } transition-colors`}
                    />
                  </button>
                ))}
                <span className={`text-xs font-mono font-bold ml-2 ${isDarkMode ? 'text-stone-400' : 'text-stone-500'}`}>
                  {rating} {r.of5}
                </span>
              </div>
            </div>

            {/* Service */}
            <div className="space-y-1.5">
              <label className={`text-[10px] font-bold tracking-widest uppercase block ${isDarkMode ? 'text-stone-400' : 'text-stone-500'}`}>
                {r.serviceLabel}
              </label>
              <select
                aria-label={r.serviceLabel}
                value={service}
                onChange={(e) => setService(e.target.value)}
                className={`w-full border rounded-xl py-3 px-3 text-xs font-medium focus:ring-1 focus:ring-pink-500 outline-none transition-all ${
                  isDarkMode 
                    ? 'bg-stone-950 border-stone-800 text-stone-100 focus:border-pink-500' 
                    : 'bg-white border-stone-200 text-stone-800 focus:border-pink-600'
                }`}
              >
                <option value="Volume">Volume</option>
                <option value="Hybrid">Hybrid</option>
                <option value="Classic">Classic</option>
                <option value="Wet Set">Wet Set</option>
                <option value="Lash Cleaning Package">Lash Cleaning Package</option>
              </select>
            </div>

            {/* Review Text */}
            <div className="space-y-1.5">
              <label className={`text-[10px] font-bold tracking-widest uppercase block ${isDarkMode ? 'text-stone-400' : 'text-stone-500'}`}>
                {r.reviewLabel}
              </label>
              <textarea
                rows={4}
                maxLength={1000}
                aria-label={r.reviewLabel}
                placeholder={r.reviewPlaceholder}
                value={text}
                onChange={(e) => setText(e.target.value)}
                className={`w-full border rounded-xl py-3 px-4 text-xs font-sans outline-none focus:ring-1 focus:ring-pink-500 transition-all resize-none leading-relaxed ${
                  isDarkMode 
                    ? 'bg-stone-950 border-stone-800 text-stone-100 placeholder-stone-600 focus:border-pink-500' 
                    : 'bg-white border-stone-200 text-stone-800 focus:border-pink-600'
                }`}
              />
            </div>

            <button
              type="submit"
              disabled={sending}
              className="w-full py-3.5 bg-pink-600 hover:bg-pink-700 text-white disabled:opacity-50 rounded-xl text-xs font-bold tracking-widest transition-all shadow-sm cursor-pointer flex items-center justify-center space-x-2"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{sending ? r.sending : r.publish}</span>
            </button>
          </form>
        </div>

        {/* Reviews Board */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* Community Score */}
          {reviews.length === 0 ? (
            <p className={`border border-dashed rounded-2xl p-10 text-center text-sm ${isDarkMode ? 'border-stone-700 text-stone-400' : 'border-stone-300 text-stone-500'}`}>{r.empty}</p>
          ) : <div className={`border p-5 rounded-2xl flex items-center justify-between shadow-xs transition-colors ${
            isDarkMode ? 'bg-stone-900 border-stone-800' : 'bg-white border-stone-200'
          }`}>
            <div className="space-y-0.5">
              <span className="text-[10px] font-mono text-stone-400 block tracking-wider uppercase">{r.communityScore}</span>
              <div className="flex items-baseline space-x-2">
                <span className={`font-serif text-3xl font-extrabold ${isDarkMode ? 'text-stone-50' : 'text-stone-900'}`}>{getAverageRating()}</span>
                <span className="text-stone-400 text-xs font-sans font-light">{r.ratingOf}</span>
              </div>
            </div>

            <div className="flex items-center space-x-1 text-pink-500">
              {[1, 2, 3, 4, 5].map((starNum) => (
                <Star key={starNum} className={`w-5 h-5 shrink-0 ${starNum <= Math.round(Number(getAverageRating())) ? 'fill-pink-500 text-pink-500' : 'text-stone-500'}`} />
              ))}
              <span className={`text-xs font-mono font-bold ml-2 ${isDarkMode ? 'text-stone-400' : 'text-stone-500'}`}>({reviews.length} {r.reviews})</span>
            </div>
          </div>}

          {/* Review list */}
          <div className={`space-y-4 max-h-[580px] overflow-y-auto pr-2 flex flex-col divide-y ${
            isDarkMode ? 'divide-stone-800' : 'divide-stone-100'
          }`}>
            {reviews.map((rev) => (
              <div key={rev.id} className="pt-5 first:pt-0 pb-1 flex flex-col space-y-3">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <div className="flex items-center space-x-2">
                      <span className={`font-serif text-[15px] font-bold ${isDarkMode ? 'text-stone-100' : 'text-stone-900'}`}>{rev.name}</span>
                    </div>
                    <span className="text-[10px] font-mono text-pink-500 font-semibold uppercase">{rev.service}</span>
                  </div>
                  <span className="text-[10px] font-sans text-stone-400 font-light">{new Date(rev.createdAt).toLocaleDateString(lang === 'fr' ? 'fr-CA' : 'en-CA', { month: 'long', day: 'numeric', year: 'numeric' })}</span>
                </div>

                <div className="flex items-center text-pink-500">
                  {[1, 2, 3, 4, 5].map((itemVal) => (
                    <Star
                      key={itemVal}
                      className={`w-3.5 h-3.5 shrink-0 ${
                        itemVal <= rev.rating ? 'fill-pink-500 text-pink-500' : isDarkMode ? 'text-stone-800' : 'text-stone-200'
                      }`}
                    />
                  ))}
                </div>

                <div className={`relative pl-4 border-l text-xs sm:text-sm leading-relaxed font-sans font-light italic ${
                  isDarkMode ? 'border-stone-800 text-stone-300' : 'border-stone-200 text-stone-600'
                }`}>
                  <Quote className={`w-8 h-8 absolute -top-2 -left-1 -z-10 transform scale-x-[-1] ${
                    isDarkMode ? 'text-stone-800/25' : 'text-stone-100'
                  }`} />
                  <p className="z-10 relative">{rev.text}</p>
                </div>
              </div>
            ))}
          </div>

        </div>

      </div>
    </div>
  );
}
