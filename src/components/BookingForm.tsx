/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Calendar, User, Phone, Mail, Clock, MessageSquare, CheckCircle, Award, ArrowRight, CornerDownRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { CardElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { quote, WISPY_PRICE } from '../../shared/catalog.js';
import { getSlots, keyToLabel, labelToKey, MIN_NOTICE_HOURS, parseTime, toUtcMs, type Busy, type Settings } from '../../shared/schedule.js';
import { api, BookingResult, errorCode } from '../api';
import { LASH_PRODUCTS } from '../data';
import { showDate, showMoney, showTime } from '../format';
import { useLanguage } from '../i18n/LanguageContext';
import { LashProduct, Appointment } from '../types';

// A deposit that was paid but not yet turned into a booking (for example the
// connection dropped). Remembered so it is finished, never charged twice.
const PENDING_KEY = 'nashglam_pending_payment';
const pendingPayment = {
  get: () => { try { return localStorage.getItem(PENDING_KEY); } catch { return null; } },
  set: (id: string) => { try { localStorage.setItem(PENDING_KEY, id); } catch {} },
  clear: () => { try { localStorage.removeItem(PENDING_KEY); } catch {} },
};
// Answers that mean "this payment will never become a booking".
const FINAL_ERRORS = ['slot_taken_refunded', 'payment_incomplete', 'invalid_payment'];

const toKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

interface BookingFormProps {
  settings: Settings;
  busy: Busy[] | null; // null while loading
  availabilityError: string | null;
  onBookingsChanged: () => void;
  selectedProduct: LashProduct | null;
  onSelectProduct: (product: LashProduct | null) => void;
  isDarkMode?: boolean;
  reschedulingAppointment?: Appointment | null;
  onRescheduleDone: () => void;
}

export default function BookingForm({
  settings,
  busy,
  availabilityError,
  onBookingsChanged,
  selectedProduct,
  onSelectProduct,
  isDarkMode = false,
  reschedulingAppointment,
  onRescheduleDone,
}: BookingFormProps) {
  const { t, lang } = useLanguage();
  const b = t.booking;
  const productName = (style: { id: string; name: string }) =>
    t.services.items[style.id as keyof typeof t.services.items]?.name ?? style.name;
  const optionLabel = (opt: { id: string; label: string }) =>
    t.services.optionLabels[opt.id as keyof typeof t.services.optionLabels] ?? opt.label;

  const [bookingStep, setBookingStep] = useState<'form' | 'deposit'>('form');
  const [formError, setFormError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const paidIntentId = useRef<string | null>(null);

  const stripe = useStripe();
  const elements = useElements();

  const firstBookable = new Date(Date.now() + MIN_NOTICE_HOURS * 60 * 60 * 1000);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [currentYear, setCurrentYear] = useState(firstBookable.getFullYear());
  const [currentMonth, setCurrentMonth] = useState(firstBookable.getMonth());
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<string | null>(null);
  const [selectedServiceOptionId, setSelectedServiceOptionId] = useState<string | null>(reschedulingAppointment?.selectedServiceOption?.id ?? null);
  const [wantsWispySet, setWantsWispySet] = useState(!!reschedulingAppointment?.wantsWispySet);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');

  const [confirmedBooking, setConfirmedBooking] = useState<Appointment | null>(null);

  const errorText = (err: unknown) => t.errors[errorCode(err) as keyof typeof t.errors] ?? t.errors.server_error;

  useEffect(() => {
    setFormError(null);
  }, [selectedProduct, selectedServiceOptionId, wantsWispySet, selectedDate, name, email, phone]);

  useEffect(() => {
    if (!reschedulingAppointment) return;
    onSelectProduct(LASH_PRODUCTS.find((p) => p.id === reschedulingAppointment.style.id) ?? null);
  }, [reschedulingAppointment]);

  const showConfirmation = (result: BookingResult) => {
    setConfirmedBooking(result.appointment);
    setEmailSent(result.emailSent);
    onBookingsChanged();
    document.getElementById('booking')?.scrollIntoView({ behavior: 'smooth' });
  };

  const finishPaidBooking = async (intentId: string) => {
    try {
      const result = await api.confirmBooking(intentId);
      pendingPayment.clear();
      paidIntentId.current = null;
      showConfirmation(result);
      return true;
    } catch (err) {
      if (FINAL_ERRORS.includes(errorCode(err))) {
        pendingPayment.clear();
        paidIntentId.current = null;
        throw err;
      }
      return false;
    }
  };

  // Finish a booking that was paid for in an earlier visit.
  useEffect(() => {
    const id = pendingPayment.get();
    if (!id || reschedulingAppointment) return;
    paidIntentId.current = id;
    finishPaidBooking(id).catch((err) => {
      if (errorCode(err) === 'slot_taken_refunded') setFormError(errorText(err));
    });
  }, []);

  // When moving a booking, its own current time does not count as taken.
  const busyForMe = useMemo(() => {
    const list = busy ?? [];
    if (!reschedulingAppointment) return list;
    const own = { date: labelToKey(reschedulingAppointment.date), time: reschedulingAppointment.timeSlot };
    return list.filter((x) => x.date !== own.date || x.time !== own.time);
  }, [busy, reschedulingAppointment]);

  const slotsFor = (date: Date) => (busy ? getSlots(toKey(date), settings, busyForMe) : []);

  const openDays = useMemo(() => {
    const days = new Set<number>();
    const count = new Date(currentYear, currentMonth + 1, 0).getDate();
    for (let d = 1; d <= count; d++) {
      if (slotsFor(new Date(currentYear, currentMonth, d)).some((s) => s.available)) days.add(d);
    }
    return days;
  }, [currentYear, currentMonth, settings, busy, busyForMe]);

  const activeTimeSlots = selectedDate ? slotsFor(selectedDate) : [];
  const isAtFirstMonth = new Date(currentYear, currentMonth, 1) <= new Date();

  const chooseDate = (date: Date) => {
    setSelectedDate(date);
    setSelectedTimeSlot(slotsFor(date).find((s) => s.available)?.time ?? null);
  };

  const handleManualDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const [year, month, day] = e.target.value.split('-').map(Number);
    if (!year || year < 2000 || !month || !day) return; // still typing
    const date = new Date(year, month - 1, day);
    if (!slotsFor(date).some((s) => s.available)) {
      setFormError(b.invalidDate);
      return;
    }
    setCurrentYear(year);
    setCurrentMonth(month - 1);
    chooseDate(date);
  };

  const request = () => ({
    serviceId: selectedProduct!.id,
    optionId: selectedServiceOptionId!,
    wispy: wantsWispySet,
    date: toKey(selectedDate!),
    time: selectedTimeSlot!,
  });

  const handleSlotGone = (err: unknown) => {
    if (!['slot_unavailable', 'slot_taken_refunded'].includes(errorCode(err))) return;
    setBookingStep('form');
    setSelectedTimeSlot(null);
    onBookingsChanged();
  };

  const handleProceedToDeposit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!selectedProduct) return setFormError(b.alertSelectProduct);
    if (!selectedServiceOptionId) return setFormError(b.alertService);
    if (!selectedDate || !activeTimeSlots.some((s) => s.time === selectedTimeSlot && s.available)) return setFormError(b.alertDate);
    if (reschedulingAppointment) return void handleReschedule(reschedulingAppointment);

    if (!name.trim()) return setFormError(b.alertName);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setFormError(b.alertEmail);
    if (phone.replace(/\D/g, '').length < 7) return setFormError(b.alertPhone);
    setBookingStep('deposit');
    document.getElementById('booking')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleReschedule = async (app: Appointment) => {
    setIsProcessing(true);
    try {
      const result = await api.reschedule({ email: app.customerEmail, phone: app.customerPhone }, app.id, request());
      onRescheduleDone();
      showConfirmation(result);
    } catch (err) {
      handleSlotGone(err);
      setFormError(errorText(err));
    } finally {
      setIsProcessing(false);
    }
  };

  const handleConfirmPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setIsProcessing(true);
    try {
      if (!paidIntentId.current) {
        const card = elements?.getElement(CardElement);
        if (!stripe || !card) return setFormError(t.errors.network);

        const { clientSecret } = await api.startPayment({ ...request(), name, email, phone, notes, lang });
        const payment = await stripe.confirmCardPayment(clientSecret, {
          payment_method: { card, billing_details: { name, email, phone } },
        });
        // Stripe's own message explains declined cards best.
        if (payment.error) return setFormError(payment.error.message || t.errors.payment_incomplete);
        paidIntentId.current = payment.paymentIntent.id;
        pendingPayment.set(payment.paymentIntent.id);
      }
      if (!(await finishPaidBooking(paidIntentId.current))) setFormError(t.errors.paid_not_saved);
    } catch (err) {
      handleSlotGone(err);
      setFormError(errorText(err));
    } finally {
      setIsProcessing(false);
    }
  };

  const handleResetAppointment = () => {
    setConfirmedBooking(null);
    setBookingStep('form');
    setSelectedDate(null);
    setSelectedTimeSlot(null);
    setSelectedServiceOptionId(null);
    setWantsWispySet(false);
    setNotes('');
  };

  const handleDownloadICS = () => {
    if (!confirmedBooking) return;

    const formatICSDate = (ms: number) => new Date(ms).toISOString().replace(/[-:]|\.\d{3}/g, '');
    const start = toUtcMs(labelToKey(confirmedBooking.date), parseTime(confirmedBooking.timeSlot));
    const dtStart = formatICSDate(start);
    const dtEnd = formatICSDate(start + (confirmedBooking.style.durationMin || 90) * 60 * 1000);
    const dtStamp = formatICSDate(Date.now());

    const icsContent = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//NashGlam Lashes//Boutique Lash Booking//EN',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'BEGIN:VEVENT',
      `SUMMARY:NashGlam Lash Styling (${confirmedBooking.style.name})`,
      `UID:${confirmedBooking.id}@nashglamlashes.com`,
      `DTSTART:${dtStart}`,
      `DTEND:${dtEnd}`,
      `DTSTAMP:${dtStamp}`,
      `DESCRIPTION:${confirmedBooking.style.name}${confirmedBooking.selectedServiceOption ? ' (' + confirmedBooking.selectedServiceOption.label + ')' : ''}${confirmedBooking.wantsWispySet ? ' + Wispy' : ''}\\nBooking ${confirmedBooking.id}`,
      `LOCATION:${(confirmedBooking.address || 'NashGlam Lashes, Terrebonne, QC').replace(/,/g, '\\,')}`,
      'STATUS:CONFIRMED',
      'END:VEVENT',
      'END:VCALENDAR'
    ].join('\r\n');

    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `booking-${confirmedBooking.id}.ics`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const activeProduct = selectedProduct || LASH_PRODUCTS[0];
  const computedPrice = quote(activeProduct.id, selectedServiceOptionId ?? 'full', wantsWispySet)?.total ?? activeProduct.price;
  const deposit = showMoney(settings.depositAmount, lang);
  const activeOption = activeProduct.serviceOptions?.find((o) => o.id === selectedServiceOptionId);

  return (
    <div className={`transition-all duration-300 border rounded-2xl p-6 sm:p-10 shadow-sm ${
      isDarkMode 
        ? 'bg-stone-900 border-stone-800 text-stone-100 shadow-stone-950/25' 
        : 'bg-stone-50 border-stone-200/80 text-stone-800 shadow-stone-100/40'
    }`}>
      <AnimatePresence mode="wait">
        
        {!confirmedBooking ? (
          /* --- BOOKING SCHEDULER LAYOUT --- */
          <motion.div
            key="scheduler"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="space-y-6"
          >
            <div className={`border-b pb-4 space-y-2 ${isDarkMode ? 'border-stone-800' : 'border-stone-200/60'}`}>
              <span className="text-xs font-mono font-medium tracking-widest text-pink-500 uppercase">
                {b.badge}
              </span>
              <h2 className={`font-serif text-2xl sm:text-3xl font-medium ${isDarkMode ? 'text-stone-100' : 'text-stone-900'}`}>
                {reschedulingAppointment ? b.titleReschedule : (bookingStep === 'form' ? b.titleForm : b.titleDeposit)}
              </h2>
              <p className={`font-sans text-xs sm:text-sm ${isDarkMode ? 'text-stone-400' : 'text-stone-500'}`}>
                {reschedulingAppointment ? b.descReschedule : bookingStep === 'form' ? b.descForm : b.descDeposit(deposit)}
              </p>
              {bookingStep === 'form' && (
                <div className={`inline-flex items-center space-x-1.5 py-1.5 px-3 rounded-full text-[10px] font-mono font-semibold tracking-widest border ${
                  isDarkMode
                    ? 'bg-amber-950/30 border-amber-800/40 text-amber-400'
                    : 'bg-amber-50 border-amber-200 text-amber-700'
                }`}>
                  <Clock className="w-3 h-3 shrink-0" />
                  <span>
                    {b.noticeBadge}
                  </span>
                </div>
              )}
            </div>

            <form onSubmit={bookingStep === 'form' ? handleProceedToDeposit : handleConfirmPayment} className="space-y-6">
              
              {bookingStep === 'form' ? (
                <>
                  {/* 1. SELECT SERVICE TREATMENT */}
                  <div className="space-y-2">
                    <label className={`text-xs font-semibold tracking-widest block ${isDarkMode ? 'text-stone-300' : 'text-stone-700'}`}>
                      {b.step1} <span className="text-pink-500">*</span>
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {LASH_PRODUCTS.map((p) => (
                        <div key={p.id} className="flex flex-col space-y-2">
                          <button
                            type="button"
                            onClick={() => {
                              if (selectedProduct?.id === p.id) {
                                onSelectProduct(null);
                                setSelectedServiceOptionId(null);
                              } else {
                                onSelectProduct(p);
                                setSelectedServiceOptionId(null);
                              }
                            }}
                            className={`flex items-center justify-between p-3.5 border rounded-xl transition-all text-left cursor-pointer ${
                              selectedProduct?.id === p.id
                                ? isDarkMode 
                                  ? 'border-pink-500 bg-pink-950/30 text-stone-100 shadow-2xs' 
                                  : 'border-pink-500 bg-pink-50/40 text-stone-900 shadow-2xs'
                                : isDarkMode 
                                  ? 'border-stone-800 bg-stone-950 text-stone-400 hover:border-stone-700' 
                                  : 'border-stone-200 bg-white text-stone-600 hover:border-stone-300'
                            }`}
                          >
                            <div>
                              <span className={`text-xs font-bold font-serif block ${selectedProduct?.id === p.id ? 'text-pink-500' : isDarkMode ? 'text-stone-200' : 'text-stone-800'}`}>{productName(p)}</span>
                              <span className="text-[10px] font-mono mt-0.5 text-stone-400 block uppercase">
                                {p.durationMin} {b.mins}
                              </span>
                            </div>
                            <span className={`text-sm font-bold ${selectedProduct?.id === p.id ? 'text-pink-500' : isDarkMode ? 'text-stone-200' : 'text-stone-800'}`}>{showMoney(p.price, lang)}</span>
                          </button>
                          
                          {selectedProduct?.id === p.id && p.serviceOptions && (
                            <div className="pl-4 pr-1 py-1 space-y-2 border-l-2 border-pink-500/30 ml-2 animate-in fade-in slide-in-from-top-2 duration-200">
                              <label className={`text-[9px] uppercase font-bold tracking-widest block ${isDarkMode ? 'text-stone-400' : 'text-stone-500'}`}>
                                {b.serviceType} <span className="text-pink-500">*</span>
                              </label>
                              <div className="flex flex-col space-y-1.5">
                                {p.serviceOptions.map((opt) => (
                                  <button
                                    key={opt.id}
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      if (selectedServiceOptionId === opt.id) {
                                        setSelectedServiceOptionId(null);
                                      } else {
                                        setSelectedServiceOptionId(opt.id);
                                      }
                                    }}
                                    className={`flex items-center justify-between p-2.5 border rounded-lg transition-all text-left cursor-pointer ${
                                      selectedServiceOptionId === opt.id
                                        ? isDarkMode ? 'border-pink-500 bg-pink-950/30 text-pink-400' : 'border-pink-500 bg-pink-50 text-pink-600'
                                        : isDarkMode ? 'border-stone-800 bg-stone-900/50 text-stone-400' : 'border-stone-200 bg-stone-50 text-stone-600'
                                    }`}
                                  >
                                    <span className="text-[10px] font-semibold tracking-wide">{optionLabel(opt)}</span>
                                    <span className="text-[10px] font-bold">{showMoney(opt.price, lang)}</span>
                                  </button>
                                ))}
                              </div>
                              <div className="mt-3">
                                  <label className={`flex items-center space-x-2 cursor-pointer p-2.5 rounded-lg border transition-all ${
                                    wantsWispySet 
                                      ? isDarkMode ? 'border-pink-500 bg-pink-950/30' : 'border-pink-500 bg-pink-50'
                                      : isDarkMode ? 'border-stone-800 bg-stone-900/50' : 'border-stone-200 bg-stone-50'
                                  }`}>
                                    <input 
                                      type="checkbox" 
                                      checked={wantsWispySet}
                                      onChange={(e) => setWantsWispySet(e.target.checked)}
                                      className="accent-pink-500 w-4 h-4 rounded cursor-pointer"
                                    />
                                    <div className="flex-1 flex justify-between items-center">
                                      <span className={`text-[10px] font-semibold tracking-wide ${wantsWispySet ? (isDarkMode ? 'text-pink-400' : 'text-pink-600') : (isDarkMode ? 'text-stone-300' : 'text-stone-700')}`}>
                                        {b.addWispy}
                                      </span>
                                      <span className={`text-[10px] font-bold ${wantsWispySet ? (isDarkMode ? 'text-pink-400' : 'text-pink-600') : 'text-stone-400'}`}>+{showMoney(WISPY_PRICE, lang)}</span>
                                    </div>
                                  </label>
                                </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>


                  {/* 2. SELECT DATE CALENDAR & TIME SLOTS */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-1.5">
                    
                    {/* Monthly calendar grid */}
                    <div className="space-y-2 lg:col-span-7">
                      <div className="flex items-center justify-between">
                        <label className={`text-xs font-semibold tracking-widest flex items-center space-x-1 ${isDarkMode ? 'text-stone-300' : 'text-stone-700'}`}>
                          <Calendar className="w-4 h-4 text-pink-500" />
                          <span>{b.step2} <span className="text-pink-500">*</span></span>
                        </label>
                        <input 
                          type="date"
                          aria-label={b.step2}
                          value={selectedDate ? toKey(selectedDate) : ''}
                          onChange={handleManualDateChange}
                          min={toKey(firstBookable)}
                          className={`text-[10px] font-mono tracking-widest px-2.5 py-1.5 border rounded-lg outline-none transition-all cursor-pointer ${
                            isDarkMode 
                              ? 'bg-stone-900 border-stone-800 text-stone-300 focus:border-pink-500' 
                              : 'bg-white border-stone-200 text-stone-700 focus:border-pink-500 shadow-2xs'
                          }`}
                        />
                      </div>
                      
                      <div className={`p-4 rounded-xl border ${isDarkMode ? 'bg-stone-950/65 border-stone-800/85' : 'bg-white border-stone-200'} shadow-2xs`}>
                        {/* Month navigation header */}
                        <div className="flex items-center justify-between pb-3.5 pt-0.5">
                          <span className={`text-[11px] font-mono tracking-widest font-bold uppercase ${isDarkMode ? 'text-pink-400' : 'text-pink-600'}`}>
                            {b.months[currentMonth]} {currentYear}
                          </span>
                          <div className="flex space-x-1.5">
                            <button
                              type="button"
                              aria-label="&larr;"
                              disabled={isAtFirstMonth}
                              onClick={() => {
                                if (currentMonth === 0) {
                                  setCurrentMonth(11);
                                  setCurrentYear(prev => prev - 1);
                                } else {
                                  setCurrentMonth(prev => prev - 1);
                                }
                              }}
                              className={`p-1.5 rounded-lg border transition-all cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed ${
                                isDarkMode ? 'border-stone-800 hover:bg-stone-800/80 text-stone-300' : 'border-stone-200 hover:bg-stone-100 text-stone-700'
                              }`}
                            >
                              <ChevronLeft className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              aria-label="&rarr;"
                              onClick={() => {
                                if (currentMonth === 11) {
                                  setCurrentMonth(0);
                                  setCurrentYear(prev => prev + 1);
                                } else {
                                  setCurrentMonth(prev => prev + 1);
                                }
                              }}
                              className={`p-1.5 rounded-lg border transition-all cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed ${
                                isDarkMode ? 'border-stone-800 hover:bg-stone-800/80 text-stone-300' : 'border-stone-200 hover:bg-stone-100 text-stone-700'
                              }`}
                            >
                              <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Weekday row */}
                        <div className="grid grid-cols-7 gap-1 text-center font-mono text-[9px] font-bold tracking-wider text-stone-400 uppercase border-b pb-2 mb-2.5 border-dashed border-stone-800/20 dark:border-stone-800/60">
                          {b.weekdays.map(d => <span key={d}>{d}</span>)}
                        </div>

                        {/* Calendar day cells */}
                        <div className="grid grid-cols-7 gap-1.5">
                          {(() => {
                            const firstDayIndex = new Date(currentYear, currentMonth, 1).getDay();
                            const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
                            const cells = [];
                            
                            for (let i = 0; i < firstDayIndex; i++) {
                              cells.push(null);
                            }
                            for (let d = 1; d <= daysInMonth; d++) {
                              cells.push(new Date(currentYear, currentMonth, d));
                            }
                            
                            return cells.map((cellDate, idx) => {
                              if (!cellDate) {
                                return <div key={`empty-${idx}`} />;
                              }
                              
                              const cellDayNum = cellDate.getDate();
                              const today = new Date();
                              const isSelected = selectedDate &&
                                selectedDate.getDate() === cellDate.getDate() &&
                                selectedDate.getMonth() === cellDate.getMonth() &&
                                selectedDate.getFullYear() === cellDate.getFullYear();
                                
                              const isToday = today.getDate() === cellDate.getDate() &&
                                today.getMonth() === cellDate.getMonth() &&
                                today.getFullYear() === cellDate.getFullYear();
                                
                              const isDisabled = !openDays.has(cellDayNum);
                              
                              let buttonStyle = "aspect-square rounded-lg flex flex-col items-center justify-center text-xs transition-all relative font-sans ";
                              
                              if (isDisabled) {
                                buttonStyle += isDarkMode
                                  ? "bg-stone-900/35 border border-transparent text-stone-600 line-through cursor-not-allowed opacity-35 "
                                  : "bg-stone-50 border border-transparent text-stone-300 line-through cursor-not-allowed opacity-50 ";
                              } else if (isSelected) {
                                buttonStyle += isDarkMode
                                  ? "bg-pink-600 border border-pink-500 text-stone-100 font-bold scale-[1.03] shadow-xs cursor-pointer "
                                  : "bg-stone-900 border border-stone-800 text-stone-50 font-bold scale-[1.03] shadow-xs cursor-pointer ";
                              } else {
                                buttonStyle += isDarkMode
                                  ? "border border-stone-800 bg-stone-900 hover:bg-stone-800 hover:border-stone-700 text-stone-300 cursor-pointer "
                                  : "border border-stone-200 bg-white hover:bg-stone-100/60 text-stone-700 cursor-pointer ";
                              }
                              
                              return (
                                <button
                                  key={`day-${idx}`}
                                  type="button"
                                  disabled={isDisabled}
                                  onClick={() => {
                                    if (isSelected) {
                                      setSelectedDate(null);
                                      setSelectedTimeSlot(null);
                                    } else {
                                      chooseDate(cellDate);
                                    }
                                  }}
                                  aria-label={showDate(keyToLabel(toKey(cellDate)), lang)}
                                  aria-pressed={!!isSelected}
                                  className={buttonStyle}
                                >
                                  {isToday && !isSelected && (
                                    <span className="absolute bottom-1 w-1 h-1 rounded-full bg-pink-500 animate-pulse" />
                                  )}
                                  {isSelected && (
                                    <span className="text-[8px] font-mono leading-none opacity-80">
                                      {b.monthsShort[cellDate.getMonth()]}
                                    </span>
                                  )}
                                  <span className={isSelected ? "font-bold text-xs" : "text-xs"}>
                                    {cellDayNum}
                                  </span>
                                </button>
                              );
                            });
                          })()}
                        </div>
                      </div>
                    </div>

                    {/* Time slots */}
                    <div className="space-y-2 lg:col-span-5">
                      <label className={`text-xs font-semibold tracking-widest flex items-center space-x-1 ${isDarkMode ? 'text-stone-300' : 'text-stone-700'}`}>
                        <Clock className="w-4 h-4 text-pink-500" />
                        <span>{b.step3} <span className="text-pink-500">*</span></span>
                      </label>

                      {!activeTimeSlots.some((s) => s.available) && (
                        <p role="status" className={`rounded-xl border border-dashed p-5 text-center text-xs leading-relaxed ${
                          availabilityError ? 'border-red-500/40 text-red-500' : isDarkMode ? 'border-stone-700 text-stone-400' : 'border-stone-300 text-stone-500'
                        }`}>
                          {availabilityError ?? (!busy ? b.loading : selectedDate ? b.noTimes : b.pickDate)}
                        </p>
                      )}

                      <div className="grid grid-cols-2 gap-2">
                        {activeTimeSlots.map((slot) => (
                          <button
                            key={slot.time}
                            type="button"
                            disabled={!slot.available}
                            onClick={() => {
                              if (selectedTimeSlot === slot.time) {
                                setSelectedTimeSlot(null);
                              } else {
                                setSelectedTimeSlot(slot.time);
                              }
                            }}
                            className={`py-3 px-1 border text-center rounded-xl text-[11px] font-mono font-medium transition-all ${
                              !slot.available
                                ? isDarkMode
                                  ? 'bg-stone-800/40 border-stone-800/70 text-stone-600 line-through cursor-not-allowed opacity-40'
                                  : 'bg-stone-100 border-stone-100 text-stone-300 line-through cursor-not-allowed opacity-50'
                                : selectedTimeSlot === slot.time
                                ? isDarkMode
                                  ? 'border-pink-500 bg-pink-950/35 text-pink-300 font-bold shadow-2xs'
                                  : 'border-pink-500 bg-pink-50 text-pink-700 font-bold shadow-2xs'
                                : isDarkMode
                                  ? 'border-stone-800 bg-stone-900 text-stone-300 hover:bg-stone-800/80 cursor-pointer'
                                  : 'border-stone-200 bg-white text-stone-650 hover:bg-[#fcfbf9] cursor-pointer'
                            }`}
                          >
                            {showTime(slot.time, lang)}
                          </button>
                        ))}
                      </div>
                    </div>

                  </div>

                  {/* 3. CLIENT CONTACT FORMS */}
                  {!reschedulingAppointment && (
                  <div className="space-y-3 pt-2">
                    <label className={`text-xs font-semibold tracking-widest block ${isDarkMode ? 'text-stone-300' : 'text-stone-700'}`}>
                      {b.step4} <span className="text-pink-500">*</span>
                    </label>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-stone-400">
                          <User className="w-4 h-4" />
                        </div>
                        <input
                          type="text"
                          required
                          autoComplete="name"
                          aria-label={b.namePlaceholder}
                          placeholder={b.namePlaceholder}
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          className={`w-full border rounded-xl py-3 pl-10 pr-4 text-xs outline-none focus:ring-1 focus:ring-pink-500 hover:border-stone-300 transition-all font-medium ${
                            isDarkMode
                              ? 'bg-stone-950 border-stone-800 text-stone-100 placeholder-stone-500 focus:border-pink-500'
                              : 'bg-white border-stone-200 text-stone-800 hover:border-stone-300 focus:border-pink-600'
                          }`}
                        />
                      </div>

                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-stone-400">
                          <Mail className="w-4 h-4" />
                        </div>
                        <input
                          type="email"
                          required
                          autoComplete="email"
                          aria-label={b.emailPlaceholder}
                          placeholder={b.emailPlaceholder}
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className={`w-full border rounded-xl py-3 pl-10 pr-4 text-xs outline-none focus:ring-1 focus:ring-pink-500 hover:border-stone-300 transition-all font-medium ${
                            isDarkMode
                              ? 'bg-stone-950 border-stone-800 text-stone-100 placeholder-stone-500 focus:border-pink-500'
                              : 'bg-white border-stone-200 text-stone-800 hover:border-stone-300 focus:border-pink-600'
                          }`}
                        />
                      </div>

                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-stone-400">
                          <Phone className="w-4 h-4" />
                        </div>
                        <input
                          type="tel"
                          required
                          autoComplete="tel"
                          aria-label={b.phonePlaceholder}
                          placeholder={b.phonePlaceholder}
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          className={`w-full border rounded-xl py-3 pl-10 pr-4 text-xs outline-none focus:ring-1 focus:ring-pink-500 hover:border-stone-300 transition-all font-medium ${
                            isDarkMode
                              ? 'bg-stone-950 border-stone-800 text-stone-100 placeholder-stone-500 focus:border-pink-500'
                              : 'bg-white border-stone-200 text-stone-800 hover:border-stone-300 focus:border-pink-600'
                          }`}
                        />
                      </div>
                    </div>

                    <div className="relative mt-2">
                      <div className="absolute top-3 left-3 text-stone-400">
                        <MessageSquare className="w-4 h-4" />
                      </div>
                      <textarea
                        maxLength={500}
                        aria-label={b.notesPlaceholder}
                        placeholder={b.notesPlaceholder}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        rows={2}
                        className={`w-full border rounded-xl py-3 pl-10 pr-4 text-xs outline-none focus:ring-1 focus:ring-pink-500 hover:border-stone-300 transition-all font-light ${
                          isDarkMode
                            ? 'bg-stone-950 border-stone-800 text-stone-100 placeholder-stone-500 focus:border-pink-500'
                            : 'bg-white border-stone-200 text-stone-800 hover:border-stone-300 focus:border-pink-600'
                        }`}
                      />
                    </div>
                  </div>
                  )}

                  {formError && (
                    <div className="pt-2 text-center">
                      <span className={`inline-block text-xs font-semibold px-4 py-2 rounded-lg border ${
                        isDarkMode
                          ? 'bg-red-950/40 text-red-400 border-red-900/50'
                          : 'bg-red-50 text-red-600 border-red-200'
                      }`}>
                        {formError}
                      </span>
                    </div>
                  )}

                  {/* CONFIRM BUTTON */}
                  <div className={`border-t pt-4.5 flex items-center justify-end flex-wrap gap-4 -mx-8 px-8 -mb-10 p-6 rounded-b-2xl ${
                    isDarkMode 
                      ? 'bg-stone-950 border-stone-800/80 text-stone-300' 
                      : 'bg-[#fbfaf8] border-stone-200 text-stone-600'
                  }`}>
                    {reschedulingAppointment && (
                      <button type="button" onClick={onRescheduleDone} className="text-xs text-stone-400 hover:text-pink-500 cursor-pointer">
                        {b.cancelReschedule}
                      </button>
                    )}
                    <button
                      type="submit"
                      disabled={isProcessing}
                      className="disabled:opacity-50 px-8 py-3.5 bg-pink-600 hover:bg-pink-700 border border-transparent rounded-xl text-xs font-sans font-bold tracking-widest text-white hover:shadow-md transition-all active:scale-95 cursor-pointer flex items-center space-x-2"
                    >
                      <span>{isProcessing ? b.processing : reschedulingAppointment ? b.confirmReschedule : b.confirm}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </>
              ) : (
                <>
                  {/* STEP 2: DEPOSIT */}
                  
                  <button
                    type="button"
                    disabled={isProcessing}
                    onClick={() => setBookingStep('form')}
                    className="flex items-center space-x-1.5 text-xs text-stone-400 hover:text-pink-500 transition-colors cursor-pointer font-bold uppercase tracking-wider font-mono outline-none pt-1"
                  >
                    <span>{b.editDetails}</span>
                  </button>

                  {/* BOOKING SUMMARY */}
                  <div className={`p-5 rounded-2xl border ${isDarkMode ? 'bg-stone-950/45 border-stone-800' : 'bg-white border-stone-200'} space-y-3.5 shadow-xs`}>
                    <h4 className="text-[10px] font-mono text-pink-500 uppercase font-extrabold tracking-widest block text-center sm:text-left">
                      {b.reservationSummary}
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 text-xs font-sans leading-relaxed text-center sm:text-left">
                      <div className="space-y-0.5">
                        <span className="text-[9px] text-stone-400 font-mono tracking-wider block uppercase">{b.lashLook}</span>
                        <span className={`font-serif font-bold block ${isDarkMode ? 'text-stone-100' : 'text-stone-900'}`}>
                          {productName(activeProduct)} {activeOption && `– ${optionLabel(activeOption)}`} {wantsWispySet ? '(+ Wispy)' : ''}
                        </span>
                        <span className="text-[10px] text-pink-500 block font-mono font-bold">{showMoney(computedPrice, lang)}</span>
                      </div>
                      <div className="space-y-0.5">
                        <span className="text-[9px] text-stone-400 font-mono tracking-wider block uppercase">{b.dateTime}</span>
                        <span className={`font-semibold block ${isDarkMode ? 'text-stone-200' : 'text-stone-800'}`}>
                          {selectedDate && showDate(keyToLabel(toKey(selectedDate)), lang)}
                        </span>
                        <span className="text-pink-500 font-mono font-bold">{selectedTimeSlot && showTime(selectedTimeSlot, lang)}</span>
                      </div>
                      <div className="space-y-0.5">
                        <span className="text-[9px] text-stone-400 font-mono tracking-wider block uppercase">{b.masterStylist}</span>
                        <span className={`font-semibold block ${isDarkMode ? 'text-stone-200' : 'text-stone-800'}`}>Nash</span>
                        <span className="text-stone-400 block text-[10px] font-light">{b.leadStylist}</span>
                      </div>
                    </div>
                  </div>

                  {/* DEPOSIT POLICY */}
                  <div className="space-y-3 pt-1">
                    <label className={`text-xs font-semibold tracking-widest block ${isDarkMode ? 'text-stone-300' : 'text-stone-700'}`}>
                      {b.pleaseRead}
                    </label>
                    
                    <div className={`p-4 rounded-xl border text-xs leading-relaxed space-y-2 ${
                      isDarkMode ? 'bg-stone-950 border-stone-800 text-stone-300' : 'bg-white border-stone-200 text-stone-600'
                    }`}>
                      <div className="font-extrabold text-pink-600 font-sans tracking-wider uppercase text-[10px]">
                        {b.depositPolicy}
                      </div>
                      <p className="font-sans font-light leading-normal" dangerouslySetInnerHTML={{ __html: b.depositText(deposit) }} />
                    </div>

                    {/* Card inputs */}
                    <div className={`p-4.5 rounded-xl border max-w-md mx-auto space-y-3 ${
                      isDarkMode ? 'bg-stone-900/60 border-stone-800' : 'bg-stone-50 border-stone-200'
                    }`}>
                      <span className="text-xl font-bold font-sans text-pink-500 block tracking-widest uppercase text-center mb-2">{b.secureCheckout} · {deposit}</span>
                      
                      <div className={`p-4 border rounded-xl transition-all ${
                        isDarkMode
                          ? 'bg-stone-950 border-stone-800 focus-within:border-pink-500'
                          : 'bg-white border-stone-200 focus-within:border-pink-500'
                      }`}>
                        <CardElement options={{
                          style: {
                            base: {
                              color: isDarkMode ? '#f5f5f4' : '#292524',
                              fontFamily: 'monospace',
                              fontSmoothing: 'antialiased',
                              fontSize: '14px',
                              '::placeholder': {
                                color: isDarkMode ? '#78716c' : '#a8a29e',
                              },
                            },
                            invalid: {
                              color: '#ef4444',
                              iconColor: '#ef4444',
                            },
                          },
                        }} />
                      </div>
                    </div>
                  </div>

                  {formError && (
                    <div className="pt-2 text-center">
                      <span className={`inline-block text-xs font-semibold px-4 py-2 rounded-lg border ${
                        isDarkMode
                          ? 'bg-red-950/40 text-red-400 border-red-900/50'
                          : 'bg-red-50 text-red-600 border-red-200'
                      }`}>
                        {formError}
                      </span>
                    </div>
                  )}

                  {/* FINAL CHECKOUT BUTTON */}
                  <div className={`border-t pt-4.5 flex items-center justify-between flex-wrap gap-4 -mx-8 px-8 -mb-10 p-6 rounded-b-2xl ${
                    isDarkMode 
                      ? 'bg-stone-950 border-stone-800/80 text-stone-300' 
                      : 'bg-[#fbfaf8] border-stone-200 text-stone-600'
                  }`}>
                    <div className="flex items-center space-x-3 text-stone-600 text-xs">
                      <Award className="w-8 h-8 text-pink-500 shrink-0" />
                      <div>
                        <span className={`font-bold block font-sans ${isDarkMode ? 'text-stone-200' : 'text-stone-900'}`}>{b.securedDeposit}</span>
                        <span className="font-light text-[11px] block text-stone-400">{b.cashmere}</span>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={!stripe || isProcessing}
                      className="px-8 py-3.5 bg-pink-600 hover:bg-pink-700 border border-transparent rounded-xl text-xs font-sans font-bold tracking-widest text-white hover:shadow-md transition-all active:scale-95 cursor-pointer flex items-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <span>{isProcessing ? b.processing : b.getBooked}</span>
                      {!isProcessing && <ArrowRight className="w-4 h-4" />}
                    </button>
                  </div>
                </>
              )}

            </form>
          </motion.div>
        ) : (
          
          /* --- VOUCHER SUCCESS STATE --- */
          <motion.div
            key="voucher"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col items-center justify-center py-6"
          >
            <div className={`p-3 rounded-full border flex items-center justify-center mb-4 transition-colors ${
              isDarkMode ? 'bg-emerald-950/40 border-emerald-800/40' : 'bg-emerald-50 border-emerald-200'
            }`}>
              <CheckCircle className="w-10 h-10 text-emerald-500 animate-bounce" />
            </div>

            <h3 className={`font-serif text-2xl font-bold block text-center ${isDarkMode ? 'text-stone-100' : 'text-stone-900'}`}>
              {b.appointmentConfirmed}
            </h3>
            <p className={`font-sans text-xs text-center mt-1 max-w-sm ${isDarkMode ? 'text-stone-400' : 'text-stone-500'}`}>
              {emailSent && (
                <>{b.voucherEmailSent} <span className={`font-semibold ${isDarkMode ? 'text-stone-200' : 'text-stone-700'}`}>{confirmedBooking.customerEmail}</span>. </>
              )}
              {b.voucherRead} {b.saveVoucher}
            </p>

            {/* Voucher */}
            <div className={`w-full max-w-sm border rounded-2xl shadow-md overflow-hidden font-mono mt-6 relative transition-colors ${
              isDarkMode 
                ? 'bg-stone-950 border-stone-800 text-stone-300' 
                : 'bg-white border-stone-300/80 text-stone-800'
            }`}>
              <div className="absolute top-0 inset-x-0 h-2.5 bg-gradient-to-r from-pink-600 via-stone-900 to-pink-500" />
              
              <div className="p-5 space-y-4">
                
                {/* Voucher Header */}
                <div className={`flex items-center justify-between border-b pb-3 text-[10px] ${isDarkMode ? 'border-stone-800/60' : 'border-stone-200/60'}`}>
                  <div>
                    <span className="font-bold block tracking-wider">{b.voucherHeader}</span>
                    <span className="text-stone-400">{confirmedBooking.id}</span>
                  </div>
                  <div className="text-right">
                    <span className="bg-emerald-100 text-emerald-800 font-bold py-1 px-2 rounded-full uppercase text-[8px] tracking-widest text-emerald-500 inline-block">
                      {b.paidDeposit}
                    </span>
                  </div>
                </div>

                {/* Treatment */}
                <div className="space-y-1.5 text-xs">
                  <span className="text-[9px] text-stone-400 block tracking-widest uppercase">{b.treatmentArtist}</span>
                  <div className={`font-serif font-bold text-sm ${isDarkMode ? 'text-stone-100' : 'text-stone-900'}`}>
                    {productName(confirmedBooking.style)} {confirmedBooking.selectedServiceOption && `– ${optionLabel(confirmedBooking.selectedServiceOption)}`} {confirmedBooking.wantsWispySet ? '(+ Wispy)' : ''}
                  </div>
                  <div className="flex items-center text-[10px] text-stone-500 space-x-1">
                    <CornerDownRight className="w-3.5 h-3.5 text-pink-600 shrink-0" />
                    <span>{b.stylist} <span className={`font-semibold ${isDarkMode ? 'text-stone-300' : 'text-stone-700'}`}>Nash</span></span>
                  </div>
                </div>

                {/* Date & Time */}
                <div className={`grid grid-cols-2 gap-4 border-t border-b py-3 text-xs ${isDarkMode ? 'border-stone-800' : 'border-stone-100'}`}>
                  <div>
                    <span className="text-[9px] text-stone-400 block tracking-widest uppercase">{b.scheduledDate}</span>
                    <span className={`font-semibold ${isDarkMode ? 'text-stone-100' : 'text-stone-900'}`}>{showDate(confirmedBooking.date, lang)}</span>
                  </div>
                  <div>
                    <span className="text-[9px] text-stone-400 block tracking-widest uppercase">{b.arrivalTime}</span>
                    <span className="font-semibold text-pink-600">{showTime(confirmedBooking.timeSlot, lang)}</span>
                  </div>
                </div>

                {/* Address */}
                <div className="space-y-1 text-xs">
                  <span className="text-[9px] text-stone-400 block tracking-widest uppercase">{b.address}</span>
                  <div className={`font-medium ${isDarkMode ? 'text-stone-200' : 'text-stone-800'}`}>{confirmedBooking.address || b.addressLater}</div>
                </div>

                {/* Client */}
                <div className="space-y-1 text-xs">
                  <span className="text-[9px] text-stone-400 block tracking-widest uppercase">{b.guestDetails}</span>
                  <div className={`font-medium ${isDarkMode ? 'text-stone-200' : 'text-stone-800'}`}>{confirmedBooking.customerName}</div>
                  <div className="text-[10px] text-stone-450">{confirmedBooking.customerPhone}</div>
                </div>

                {/* Billing */}
                <div className={`border-t pt-3 space-y-1.5 text-xs ${isDarkMode ? 'border-stone-800' : 'border-stone-100'}`}>
                  <span className="text-[9px] text-stone-400 block tracking-widest uppercase">{b.billingSummary}</span>
                  <div className="flex justify-between font-mono text-[11px]">
                    <span>{b.treatmentPrice}</span>
                    <span className={`font-semibold ${isDarkMode ? 'text-stone-100' : 'text-stone-900'}`}>{showMoney(confirmedBooking.totalPrice, lang)}</span>
                  </div>
                  <div className="flex justify-between font-mono text-emerald-500 text-[11px]">
                    <span>{b.depositPaid}</span>
                    <span className="font-bold">-{showMoney(confirmedBooking.depositAmount ?? 25, lang)}</span>
                  </div>
                  <div className={`flex justify-between font-mono text-[11px] border-t pt-1 border-dashed ${isDarkMode ? 'border-stone-800' : 'border-stone-200'}`}>
                    <span>{b.remainingDue}</span>
                    <span className="font-bold text-pink-500">{showMoney(confirmedBooking.totalPrice - (confirmedBooking.depositAmount ?? 25), lang)}</span>
                  </div>
                  <p className="text-[8px] text-pink-500 font-sans tracking-tight leading-normal font-light pt-1">
                    {b.depositNote}
                  </p>
                </div>

                {/* Barcode */}
                <div className={`pt-3 border-t flex flex-col items-center ${isDarkMode ? 'border-stone-800' : 'border-stone-100'}`}>
                  <div className="w-full h-8 flex items-end justify-between px-4">
                    {Array.from({ length: 28 }).map((_, i) => (
                      <div
                        key={i}
                        className={`rounded-xs ${isDarkMode ? 'bg-stone-300' : 'bg-stone-900'}`}
                        style={{
                          width: i % 3 === 0 ? '4px' : i % 5 === 0 ? '1px' : '2px',
                          height: i % 4 === 0 ? '70%' : i % 3 === 0 ? '100%' : '85%',
                        }}
                      />
                    ))}
                  </div>
                  <span className="text-[8px] text-stone-400 font-mono tracking-widest uppercase mt-1.5">
                    * CONF-{confirmedBooking.id} *
                  </span>
                </div>

              </div>
            </div>

            <button
              onClick={handleDownloadICS}
              className={`mt-6 inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl border text-xs font-sans font-bold tracking-widest transition-all cursor-pointer ${
                isDarkMode 
                  ? 'bg-stone-900 border-stone-800 text-pink-400 hover:border-pink-500/50' 
                  : 'bg-white border-stone-200 text-pink-600 hover:shadow-xs hover:border-pink-500'
              }`}
            >
              <Calendar className="w-4 h-4 shrink-0 text-pink-500" />
              <span>{b.addToCalendar}</span>
            </button>

            <button
              onClick={handleResetAppointment}
              className="mt-4 text-xs text-stone-500 hover:text-pink-600 font-sans tracking-wide border-b border-transparent hover:border-pink-500 pb-0.5 cursor-pointer"
            >
              {b.bookAnother}
            </button>
          </motion.div>
        )}
        
      </AnimatePresence>
    </div>
  );
}
