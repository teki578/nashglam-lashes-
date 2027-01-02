import React, { useState } from 'react';
import { Search, Calendar, Clock, AlertTriangle } from 'lucide-react';
import { hoursUntil, labelToKey, RESCHEDULE_NOTICE_HOURS } from '../../shared/schedule.js';
import { api, errorCode } from '../api';
import { showDate, showMoney, showTime } from '../format';
import { useLanguage } from '../i18n/LanguageContext';
import { Appointment } from '../types';

interface ManageAppointmentProps {
  isDarkMode?: boolean;
  onRescheduleStart: (appointment: Appointment) => void;
  onCancelled: () => void;
  onBackToBooking: () => void;
}

export default function ManageAppointment({ isDarkMode = false, onRescheduleStart, onCancelled, onBackToBooking }: ManageAppointmentProps) {
  const { t, lang } = useLanguage();
  const m = t.manage;
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [cancellingId, setCancellingId] = useState('');
  const [message, setMessage] = useState<{ text: string; isError: boolean } | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);

  const errorText = (err: unknown) => t.errors[errorCode(err) as keyof typeof t.errors] ?? t.errors.server_error;

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setLoading(true);
    setAppointments([]);
    try {
      const found = (await api.lookup({ email, phone })).appointments;
      setAppointments(found);
      if (!found.length) setMessage({ text: m.none, isError: true });
    } catch (err) {
      setMessage({ text: errorText(err), isError: true });
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async (app: Appointment) => {
    if (!window.confirm(m.confirmCancel)) return;
    setMessage(null);
    setCancellingId(app.id);
    try {
      await api.cancel({ email: app.customerEmail, phone: app.customerPhone }, app.id);
      setAppointments((prev) => prev.filter((a) => a.id !== app.id));
      setMessage({ text: m.cancelled, isError: false });
      onCancelled();
    } catch (err) {
      setMessage({ text: errorText(err), isError: true });
    } finally {
      setCancellingId('');
    }
  };

  const label = `block text-xs font-bold tracking-widest uppercase mb-2 ${isDarkMode ? 'text-stone-400' : 'text-stone-500'}`;
  const input = `w-full px-4 py-3 rounded-xl border outline-none focus:ring-2 focus:ring-pink-500 transition-all ${
    isDarkMode ? 'bg-[#0c0a09] border-stone-800 text-stone-200' : 'bg-stone-50 border-stone-200 text-stone-900'
  }`;

  return (
    <div className={`w-full max-w-2xl mx-auto p-6 md:p-10 rounded-2xl border shadow-xl ${isDarkMode ? 'bg-[#1c1917] border-stone-800' : 'bg-white border-stone-200'}`}>
      <button onClick={onBackToBooking} className="mb-6 text-xs font-bold tracking-widest uppercase text-pink-500 hover:text-pink-600 cursor-pointer">
        &larr; {m.back}
      </button>
      <h2 className={`font-serif text-3xl font-bold ${isDarkMode ? 'text-stone-100' : 'text-stone-900'}`}>{m.title}</h2>
      <p className={`text-sm mt-2 mb-8 ${isDarkMode ? 'text-stone-400' : 'text-stone-500'}`}>{m.subtitle}</p>

      <form onSubmit={handleSearch} className="space-y-4">
        <div>
          <label htmlFor="manage-email" className={label}>{m.email}</label>
          <input id="manage-email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder={m.emailPlaceholder} className={input} />
        </div>
        <div>
          <label htmlFor="manage-phone" className={label}>{m.phone}</label>
          <input id="manage-phone" type="tel" autoComplete="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder={m.phonePlaceholder} className={input} />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="w-full py-4 rounded-xl bg-pink-600 hover:bg-pink-700 text-white font-bold tracking-widest text-xs uppercase flex items-center justify-center space-x-2 transition-all disabled:opacity-50 cursor-pointer"
        >
          <Search className="w-4 h-4" />
          <span>{loading ? m.searching : m.find}</span>
        </button>
        {message && (
          <p role="status" className={`text-sm text-center ${message.isError ? 'text-red-500' : 'text-emerald-500'}`}>{message.text}</p>
        )}
      </form>

      {appointments.length > 0 && (
        <div className="space-y-4 mt-8">
          <h3 className={`text-sm font-bold tracking-widest uppercase ${isDarkMode ? 'text-stone-300' : 'text-stone-700'}`}>{m.yours}</h3>
          {appointments.map((app) => {
            const canReschedule = hoursUntil(labelToKey(app.date), app.timeSlot) >= RESCHEDULE_NOTICE_HOURS;
            const style = t.services.items[app.style.id as keyof typeof t.services.items]?.name ?? app.style.name;
            const option = app.selectedServiceOption
              && (t.services.optionLabels[app.selectedServiceOption.id as keyof typeof t.services.optionLabels] ?? app.selectedServiceOption.label);
            const deposit = app.depositAmount ?? 25;
            return (
              <div key={app.id} className={`p-5 rounded-xl border ${isDarkMode ? 'bg-[#0c0a09] border-stone-800' : 'bg-stone-50 border-stone-200'}`}>
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <h4 className={`font-bold ${isDarkMode ? 'text-stone-100' : 'text-stone-900'}`}>{style}{option && ` – ${option}`}{app.wantsWispySet && ' + Wispy'}</h4>
                    <div className={`mt-2 space-y-1 text-sm ${isDarkMode ? 'text-stone-400' : 'text-stone-600'}`}>
                      <p className="flex items-center space-x-2"><Calendar className="w-3.5 h-3.5" /> <span>{showDate(app.date, lang)}</span></p>
                      <p className="flex items-center space-x-2"><Clock className="w-3.5 h-3.5" /> <span>{showTime(app.timeSlot, lang)}</span></p>
                      <p>{t.booking.leftToPay}: <span className="font-semibold text-pink-500">{showMoney(Math.max(0, app.totalPrice - deposit), lang)}</span></p>
                      {app.address && <p>{app.address}</p>}
                      {app.payTo && (
                        <div className="pt-2 space-y-1">
                          <p className="font-semibold text-amber-500">{t.booking.payTitle(showMoney(deposit, lang))}</p>
                          <p>{t.booking.payTo}: <span className="font-semibold break-all select-all">{app.payTo}</span></p>
                          <p>{t.booking.payMessage}: <span className="font-semibold select-all">{app.id}</span></p>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 min-w-[140px]">
                    {canReschedule ? (
                      <button
                        onClick={() => onRescheduleStart(app)}
                        className="px-4 py-2.5 rounded-lg bg-pink-600 hover:bg-pink-700 text-white text-xs font-bold tracking-widest uppercase transition-colors cursor-pointer"
                      >
                        {m.reschedule}
                      </button>
                    ) : (
                      <div className="px-4 py-2 rounded-lg bg-orange-500/10 text-orange-500 border border-orange-500/20 text-xs font-bold flex items-center justify-center gap-1.5">
                        <AlertTriangle className="w-3 h-3" /> {m.under24}
                      </div>
                    )}
                    <button
                      onClick={() => handleCancel(app)}
                      disabled={cancellingId === app.id}
                      className="px-4 py-2.5 rounded-lg bg-stone-200 hover:bg-red-500 hover:text-white text-stone-600 dark:bg-stone-800 dark:text-stone-400 dark:hover:bg-red-500 dark:hover:text-white text-xs font-bold tracking-widest uppercase transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {cancellingId === app.id ? m.cancelling : m.cancel}
                    </button>
                  </div>
                </div>
                {!canReschedule && (
                  <p className="mt-4 text-xs text-stone-500 leading-relaxed border-t border-dashed border-stone-500/30 pt-3">{m.under24Note}</p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
