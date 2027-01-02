/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Calendar, User, Phone, Mail, Clock, MessageSquare, CheckCircle, ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { quote, WISPY_PRICE } from '../../shared/catalog.js';
import { getSlots, keyToLabel, labelToKey, MIN_NOTICE_HOURS, parseTime, toUtcMs, type Busy, type Settings } from '../../shared/schedule.js';
import { api, BookingResult, errorCode } from '../api';
import { LASH_PRODUCTS } from '../data';
import { showDate, showMoney, showTime } from '../format';
import { useLanguage } from '../i18n/LanguageContext';
import { LashProduct, Appointment } from '../types';
import PriceSummary from './PriceSummary';

const toKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

interface BookingFormProps {
  settings: Settings;
  busy: Busy[] | null; // null while loading
  availabilityError: string | null;
  onBookingsChanged: () => void;
  selectedProduct: LashProduct | null;
  selectedOptionId: string | null; // full set or one of the refills
  onSelectOption: (optionId: string | null) => void;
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
  selectedOptionId,
  onSelectOption,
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

  const firstBookable = new Date(Date.now() + MIN_NOTICE_HOURS * 60 * 60 * 1000);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [currentYear, setCurrentYear] = useState(firstBookable.getFullYear());
  const [currentMonth, setCurrentMonth] = useState(firstBookable.getMonth());
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<string | null>(null);
  const [wantsWispySet, setWantsWispySet] = useState(!!reschedulingAppointment?.wantsWispySet);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');

  const [confirmedBooking, setConfirmedBooking] = useState<Appointment | null>(null);

  const errorText = (err: unknown) => t.errors[errorCode(err) as keyof typeof t.errors] ?? t.errors.server_error;

  useEffect(() => {
    setFormError(null);
  }, [selectedProduct, selectedOptionId, wantsWispySet, selectedDate, name, email, phone]);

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
    optionId: selectedOptionId!,
    wispy: wantsWispySet,
    date: toKey(selectedDate!),
    time: selectedTimeSlot!,
  });

  const handleSlotGone = (err: unknown) => {
    if (errorCode(err) !== 'slot_unavailable') return;
    setBookingStep('form');
    setSelectedTimeSlot(null);
    onBookingsChanged();
  };

  const handleProceedToDeposit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!selectedProduct) return setFormError(b.alertSelectProduct);
    if (!selectedOptionId) return setFormError(b.alertService);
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

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setIsProcessing(true);
    try {
      showConfirmation(await api.book({ ...request(), name, email, phone, notes, lang }));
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
    onSelectOption(null);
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
      `STATUS:${confirmedBooking.status === 'awaiting-deposit' ? 'TENTATIVE' : 'CONFIRMED'}`,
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

  const awaiting = confirmedBooking?.status === 'awaiting-deposit';
  const activeProduct = selectedProduct || LASH_PRODUCTS[0];
  const computedPrice = quote(activeProduct.id, selectedOptionId ?? 'full', wantsWispySet)?.total ?? activeProduct.price;
  const deposit = showMoney(settings.depositAmount, lang);
  // The full-set price, until the client picks a refill for this style.
  const cardOption = (p: LashProduct) =>
    (selectedProduct?.id === p.id && p.serviceOptions?.find((o) => o.id === selectedOptionId)) || p.serviceOptions![0];
  const serviceLabel = (style: { id: string; name: string }, option?: { id: string; label: string } | null, wispy?: boolean) =>
    `${productName(style)}${option ? ` – ${optionLabel(option)}` : ''}${wispy ? ' + Wispy' : ''}`;
  const activeOption = activeProduct.serviceOptions?.find((o) => o.id === selectedOptionId);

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
              <h2 className={`font-serif text-2xl sm:text-3xl font-medium ${isDarkMode ? 'text-stone-100' : 'text-stone-900'}`}>
                {reschedulingAppointment ? b.titleReschedule : (bookingStep === 'form' ? b.titleForm : b.titleDeposit)}
              </h2>
              <p className={`font-sans text-xs sm:text-sm ${isDarkMode ? 'text-stone-400' : 'text-stone-500'}`}>
                {reschedulingAppointment ? b.descReschedule : bookingStep === 'form' ? b.descForm : b.descDeposit}
              </p>
            </div>

            <form onSubmit={bookingStep === 'form' ? handleProceedToDeposit : handleBook} className="space-y-6">
              
              {bookingStep === 'form' ? (
                <>
                  {/* 1. SELECT SERVICE TREATMENT */}
                  <div className="space-y-2">
                    <label className={`text-base font-semibold block ${isDarkMode ? 'text-stone-300' : 'text-stone-700'}`}>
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
                                onSelectOption(null);
                              } else {
                                onSelectProduct(p);
                                onSelectOption(null);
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
                              <span className={`text-base font-bold font-serif block ${selectedProduct?.id === p.id ? 'text-pink-500' : isDarkMode ? 'text-stone-200' : 'text-stone-800'}`}>{productName(p)}</span>
                              <span className="text-xs font-mono mt-0.5 text-stone-400 block uppercase">
                                {p.durationMin} {b.mins}
                              </span>
                            </div>
                            <span className={`text-base font-bold text-right ${selectedProduct?.id === p.id ? 'text-pink-500' : isDarkMode ? 'text-stone-200' : 'text-stone-800'}`}>{showMoney(cardOption(p).price, lang)}<span className="block text-xs font-normal opacity-70">{optionLabel(cardOption(p))}</span></span>
                          </button>
                          
                          {selectedProduct?.id === p.id && p.serviceOptions && (
                            <div className="pl-4 pr-1 py-1 space-y-2 border-l-2 border-pink-500/30 ml-2 animate-in fade-in slide-in-from-top-2 duration-200">
                              <label className={`text-sm font-semibold block ${isDarkMode ? 'text-stone-400' : 'text-stone-500'}`}>
                                {b.serviceType} <span className="text-pink-500">*</span>
                              </label>
                              <div className="flex flex-col space-y-1.5">
                                {p.serviceOptions.map((opt) => (
                                  <button
                                    key={opt.id}
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      if (selectedOptionId === opt.id) {
                                        onSelectOption(null);
                                      } else {
                                        onSelectOption(opt.id);
                                      }
                                    }}
                                    className={`flex items-center justify-between p-2.5 border rounded-lg transition-all text-left cursor-pointer ${
                                      selectedOptionId === opt.id
                                        ? isDarkMode ? 'border-pink-500 bg-pink-950/30 text-pink-400' : 'border-pink-500 bg-pink-50 text-pink-600'
                                        : isDarkMode ? 'border-stone-800 bg-stone-900/50 text-stone-400' : 'border-stone-200 bg-stone-50 text-stone-600'
                                    }`}
                                  >
                                    <span className="text-sm font-medium">{optionLabel(opt)}</span>
                                    <span className="text-sm font-bold">{showMoney(opt.price, lang)}</span>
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
                                      <span className={`text-sm font-medium ${wantsWispySet ? (isDarkMode ? 'text-pink-400' : 'text-pink-600') : (isDarkMode ? 'text-stone-300' : 'text-stone-700')}`}>
                                        {b.addWispy}
                                      </span>
                                      <span className={`text-sm font-bold ${wantsWispySet ? (isDarkMode ? 'text-pink-400' : 'text-pink-600') : 'text-stone-400'}`}>+{showMoney(WISPY_PRICE, lang)}</span>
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
                        <label className={`text-base font-semibold flex items-center space-x-1 ${isDarkMode ? 'text-stone-300' : 'text-stone-700'}`}>
                          <Calendar className="w-4 h-4 text-pink-500" />
                          <span>{b.step2} <span className="text-pink-500">*</span></span>
                        </label>
                        <input 
                          type="date"
                          aria-label={b.step2}
                          value={selectedDate ? toKey(selectedDate) : ''}
                          onChange={handleManualDateChange}
                          min={toKey(firstBookable)}
                          className={`hidden sm:block text-xs font-mono tracking-widest px-2.5 py-1.5 border rounded-lg outline-none transition-all cursor-pointer ${
                            isDarkMode 
                              ? 'bg-stone-900 border-stone-800 text-stone-300 focus:border-pink-500' 
                              : 'bg-white border-stone-200 text-stone-700 focus:border-pink-500 shadow-2xs'
                          }`}
                        />
                      </div>
                      
                      <div className={`p-4 rounded-xl border ${isDarkMode ? 'bg-stone-950/65 border-stone-800/85' : 'bg-white border-stone-200'} shadow-2xs`}>
                        {/* Month navigation header */}
                        <div className="flex items-center justify-between pb-3.5 pt-0.5">
                          <span className={`text-xs font-mono tracking-widest font-bold uppercase ${isDarkMode ? 'text-pink-400' : 'text-pink-600'}`}>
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
                        <div className="grid grid-cols-7 gap-1 text-center font-mono text-xs font-bold tracking-wider text-stone-400 uppercase border-b pb-2 mb-2.5 border-dashed border-stone-800/20 dark:border-stone-800/60">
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
                                  <span className={isSelected ? "font-bold text-sm" : "text-sm"}>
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
                      <label className={`text-base font-semibold flex items-center space-x-1 ${isDarkMode ? 'text-stone-300' : 'text-stone-700'}`}>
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
                            className={`py-3 px-1 border text-center rounded-xl text-sm font-medium transition-all ${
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
                    <label className={`text-base font-semibold block ${isDarkMode ? 'text-stone-300' : 'text-stone-700'}`}>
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
                          className={`w-full border rounded-xl py-3 pl-10 pr-4 text-base sm:text-sm outline-none focus:ring-1 focus:ring-pink-500 hover:border-stone-300 transition-all font-medium ${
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
                          className={`w-full border rounded-xl py-3 pl-10 pr-4 text-base sm:text-sm outline-none focus:ring-1 focus:ring-pink-500 hover:border-stone-300 transition-all font-medium ${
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
                          className={`w-full border rounded-xl py-3 pl-10 pr-4 text-base sm:text-sm outline-none focus:ring-1 focus:ring-pink-500 hover:border-stone-300 transition-all font-medium ${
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
                        className={`w-full border rounded-xl py-3 pl-10 pr-4 text-base sm:text-sm outline-none focus:ring-1 focus:ring-pink-500 hover:border-stone-300 transition-all font-light ${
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

                  {!reschedulingAppointment && selectedProduct && activeOption && (
                    <PriceSummary label={serviceLabel(selectedProduct, activeOption, wantsWispySet)} total={computedPrice} deposit={settings.depositAmount} isDarkMode={isDarkMode} />
                  )}

                  {/* CONFIRM BUTTON */}
                  <div className={`border-t pt-4.5 flex items-center justify-end flex-wrap gap-4 -mx-6 sm:-mx-10 -mb-6 sm:-mb-10 p-6 sm:px-10 rounded-b-2xl ${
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
                      className="disabled:opacity-50 px-8 py-3.5 bg-pink-600 hover:bg-pink-700 border border-transparent rounded-xl text-sm font-bold text-white hover:shadow-md transition-all active:scale-95 cursor-pointer flex items-center space-x-2"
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
                    className="flex items-center space-x-1.5 text-sm text-stone-400 hover:text-pink-500 transition-colors cursor-pointer font-semibold pt-1"
                  >
                    <span>{b.editDetails}</span>
                  </button>

                  <p className="text-lg font-semibold">
                    {selectedDate && showDate(keyToLabel(toKey(selectedDate)), lang)}, {selectedTimeSlot && showTime(selectedTimeSlot, lang)}
                  </p>
                  <PriceSummary label={serviceLabel(activeProduct, activeOption, wantsWispySet)} total={computedPrice} deposit={settings.depositAmount} isDarkMode={isDarkMode} />

                  <div className="space-y-2 text-sm leading-relaxed">
                    <h3 className="text-base font-semibold">{b.howToPay}</h3>
                    <ol className="list-decimal pl-5 space-y-1.5">
                      {b.paySteps.map((step) => <li key={step}>{step}</li>)}
                    </ol>
                    <p className={`pt-1 ${isDarkMode ? 'text-stone-400' : 'text-stone-600'}`}>{b.depositText(deposit)}</p>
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
                  <div className={`border-t pt-4.5 flex items-center justify-end flex-wrap gap-4 -mx-6 sm:-mx-10 -mb-6 sm:-mb-10 p-6 sm:px-10 rounded-b-2xl ${
                    isDarkMode 
                      ? 'bg-stone-950 border-stone-800/80 text-stone-300' 
                      : 'bg-[#fbfaf8] border-stone-200 text-stone-600'
                  }`}>
                    <button
                      type="submit"
                      disabled={isProcessing}
                      className="px-8 py-3.5 bg-pink-600 hover:bg-pink-700 border border-transparent rounded-xl text-sm font-bold text-white hover:shadow-md transition-all active:scale-95 cursor-pointer flex items-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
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
              <CheckCircle className="w-10 h-10 text-emerald-500" />
            </div>

            <h3 className={`font-serif text-2xl font-bold block text-center ${isDarkMode ? 'text-stone-100' : 'text-stone-900'}`}>
              {awaiting ? b.timeHeld : b.appointmentConfirmed}
            </h3>
            <p className={`text-sm text-center mt-2 max-w-sm ${isDarkMode ? 'text-stone-400' : 'text-stone-500'}`}>
              {emailSent && (
                <>{b.voucherEmailSent} <span className={`font-semibold ${isDarkMode ? 'text-stone-200' : 'text-stone-700'}`}>{confirmedBooking.customerEmail}</span>. </>
              )}
              {b.saveVoucher}
            </p>

            {confirmedBooking.payTo && (
              <div className={`w-full max-w-sm mt-6 p-5 rounded-2xl border-2 border-pink-500 text-sm space-y-3 ${isDarkMode ? 'bg-stone-950' : 'bg-white'}`}>
                <h4 className="font-bold text-pink-500">{b.payTitle(showMoney(confirmedBooking.depositAmount ?? 25, lang))}</h4>
                <dl className="space-y-2">
                  <div>
                    <dt className="text-xs text-stone-500">{b.payTo}</dt>
                    <dd className="text-base font-bold break-all select-all">{confirmedBooking.payTo}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-stone-500">{b.payMessage}</dt>
                    <dd className="text-base font-bold select-all">{confirmedBooking.id}</dd>
                  </div>
                </dl>
                <p className="leading-relaxed">{b.payHow}</p>
                <p className={`leading-relaxed ${isDarkMode ? 'text-stone-400' : 'text-stone-600'}`}>{b.payAfter}</p>
              </div>
            )}

            {/* Booking details */}
            <div className="w-full max-w-sm mt-6 space-y-4 text-sm">
              <div>
                <p className="text-lg font-semibold">{showDate(confirmedBooking.date, lang)}, {showTime(confirmedBooking.timeSlot, lang)}</p>
                <p className={isDarkMode ? 'text-stone-400' : 'text-stone-600'}>{b.bookingNumber} <span className="font-semibold select-all">{confirmedBooking.id}</span></p>
              </div>
              <PriceSummary
                label={serviceLabel(confirmedBooking.style, confirmedBooking.selectedServiceOption, confirmedBooking.wantsWispySet)}
                total={confirmedBooking.totalPrice}
                deposit={confirmedBooking.depositAmount ?? 25}
                depositPaid={!awaiting}
                isDarkMode={isDarkMode}
              />
              {!awaiting && <p><span className="font-semibold">{b.address}:</span> {confirmedBooking.address || b.addressLater}</p>}
            </div>

            <button
              onClick={handleDownloadICS}
              className={`mt-6 inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl border text-sm font-semibold transition-all cursor-pointer ${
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
              className="mt-4 text-sm text-stone-500 hover:text-pink-600 font-sans tracking-wide border-b border-transparent hover:border-pink-500 pb-0.5 cursor-pointer"
            >
              {b.bookAnother}
            </button>
          </motion.div>
        )}
        
      </AnimatePresence>
    </div>
  );
}
