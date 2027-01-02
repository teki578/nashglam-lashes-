import React, { useState, useEffect } from 'react';
import { db, auth } from '../firebase';
import { collection, doc, setDoc, onSnapshot, updateDoc, deleteDoc } from 'firebase/firestore';
import { signOut } from 'firebase/auth';
import { Calendar, Check, Clock, LogOut, Save, Settings, Star, Plus, Trash2, User } from 'lucide-react';
import { DEFAULT_SETTINGS, labelToKey, normalizeSettings, parseTime, toUtcMs, type Settings as AvailabilitySettings } from '../../shared/schedule.js';
import { Appointment, Review } from '../types';

const startOf = (a: Appointment) => toUtcMs(labelToKey(a.date), parseTime(a.timeSlot)) || 0;

export default function AdminDashboard({ isDarkMode = false }: { isDarkMode?: boolean }) {
  const [settings, setSettings] = useState<AvailabilitySettings>(DEFAULT_SETTINGS);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [showPast, setShowPast] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [newBlockedDate, setNewBlockedDate] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const fail = (err: { code?: string }) => {
      console.error(err);
      setMessage(err.code === 'permission-denied'
        ? 'Error: this account is not allowed to see bookings. Check the admin User UID in the Firestore rules.'
        : 'Error loading data. Please refresh the page.');
    };
    const unsubs = [
      onSnapshot(doc(db, 'settings', 'availability'), (snap) => {
        setSettings(normalizeSettings(snap.data()));
        setLoaded(true);
      }, fail),
      onSnapshot(collection(db, 'appointments'), (snap) => {
        setAppointments(snap.docs.map((d) => ({ ...d.data(), id: d.id }) as Appointment));
      }, fail),
      onSnapshot(collection(db, 'reviews'), (snap) => {
        setReviews(snap.docs
          .map((d) => ({ ...d.data(), id: d.id }) as Review)
          .sort((x, y) => y.createdAt.localeCompare(x.createdAt)));
      }, fail),
    ];
    return () => unsubs.forEach((u) => u());
  }, []);

  // Runs a database change and only reports success once it is really saved.
  const run = async (change: Promise<void>, success = '') => {
    setMessage('');
    try {
      await change;
      if (success) {
        setMessage(success);
        setTimeout(() => setMessage(''), 3000);
      }
    } catch (err) {
      console.error(err);
      setMessage('Error: the change was not saved. Please try again.');
    }
  };

  const handleSave = async () => {
    if (!(settings.depositAmount >= 1)) {
      setMessage('Error: the deposit must be at least $1.');
      return;
    }
    setSaving(true);
    await run(setDoc(doc(db, 'settings', 'availability'), settings), 'Settings saved successfully!');
    setSaving(false);
  };

  const now = Date.now();
  const byStart = [...appointments].sort((x, y) => startOf(x) - startOf(y));
  const upcoming = byStart.filter((x) => startOf(x) >= now - 3 * 60 * 60 * 1000);
  const past = byStart.filter((x) => !upcoming.includes(x)).reverse();
  const shown = showPast ? past : upcoming;

  const handleAddBlockedDate = () => {
    if (!newBlockedDate) return;
    if (settings.blockedDates.includes(newBlockedDate)) return;
    setSettings(prev => ({
      ...prev,
      blockedDates: [...prev.blockedDates, newBlockedDate].sort()
    }));
    setNewBlockedDate('');
  };

  const handleRemoveBlockedDate = (date: string) => {
    setSettings(prev => ({
      ...prev,
      blockedDates: prev.blockedDates.filter(d => d !== date)
    }));
  };

  const handleToggleDay = (dayIndex: number) => {
    setSettings(prev => ({
      ...prev,
      weeklyHours: {
        ...prev.weeklyHours,
        [dayIndex]: {
          ...prev.weeklyHours[dayIndex],
          open: !prev.weeklyHours[dayIndex].open
        }
      }
    }));
  };

  const handleTimeChange = (dayIndex: number, field: 'start' | 'end', value: string) => {
    setSettings(prev => ({
      ...prev,
      weeklyHours: {
        ...prev.weeklyHours,
        [dayIndex]: {
          ...prev.weeklyHours[dayIndex],
          [field]: value
        }
      }
    }));
  };

  const daysOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  return (
    <div className={`p-6 md:p-10 rounded-2xl border-2 ring-2 ring-pink-500/50 border-pink-500 shadow-xl shadow-pink-500/20 ${isDarkMode ? 'bg-stone-950' : 'bg-white'} mt-8 relative overflow-hidden`}>
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 bg-pink-500/10 rounded-xl">
            <Settings className="w-6 h-6 text-pink-500" />
          </div>
          <div>
            <h2 className={`text-2xl font-serif font-bold ${isDarkMode ? 'text-stone-100' : 'text-stone-900'}`}>Admin Dashboard</h2>
            <p className={`text-xs font-mono mt-1 ${isDarkMode ? 'text-stone-400' : 'text-stone-500'}`}>Manage your availability and settings</p>
          </div>
        </div>
        <div className="flex items-center space-x-3">
          <button
            onClick={handleSave}
            disabled={saving || !loaded}
            className="flex items-center space-x-2 px-5 py-2.5 bg-pink-600 hover:bg-pink-700 text-white text-xs font-bold tracking-widest rounded-xl transition-all disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'SAVING...' : 'SAVE CHANGES'}</span>
          </button>
          <button
            onClick={() => signOut(auth)}
            className={`flex items-center space-x-2 px-5 py-2.5 border text-xs font-bold tracking-widest rounded-xl transition-all ${
              isDarkMode ? 'border-stone-800 hover:bg-stone-900 text-stone-300' : 'border-stone-200 hover:bg-stone-50 text-stone-600'
            }`}
          >
            <LogOut className="w-4 h-4" />
            <span>LOGOUT</span>
          </button>
        </div>
      </div>

      {message && (
        <div className={`mb-6 p-4 rounded-xl text-sm font-semibold border ${message.includes('Error') ? 'bg-red-500/10 text-red-500 border-red-500/20' : 'bg-green-500/10 text-green-500 border-green-500/20'}`}>
          {message}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Weekly Hours */}
        <div className="space-y-4">
          <div className="flex items-center space-x-2 pb-2 border-b border-dashed border-stone-800/20 dark:border-stone-800/60">
            <Clock className="w-4 h-4 text-pink-500" />
            <h3 className={`text-sm font-bold tracking-widest uppercase ${isDarkMode ? 'text-stone-300' : 'text-stone-700'}`}>Weekly Hours</h3>
          </div>
          
          <div className="space-y-3">
            {daysOfWeek.map((day, idx) => {
              const h = settings.weeklyHours[idx];
              return (
                <div key={day} className={`flex items-center justify-between p-3 rounded-xl border ${isDarkMode ? 'bg-stone-900/50 border-stone-800' : 'bg-stone-50 border-stone-100'}`}>
                  <div className="flex items-center space-x-3 w-32">
                    <input 
                      type="checkbox" 
                      checked={h.open} 
                      onChange={() => handleToggleDay(idx)}
                      className="w-4 h-4 text-pink-500 rounded focus:ring-pink-500 focus:ring-2 accent-pink-500 cursor-pointer"
                    />
                    <span className={`text-sm font-semibold ${!h.open ? 'opacity-50 line-through' : ''} ${isDarkMode ? 'text-stone-300' : 'text-stone-700'}`}>{day}</span>
                  </div>
                  
                  {h.open ? (
                    <div className="flex items-center space-x-2">
                      <input 
                        type="time" 
                        value={h.start}
                        onChange={(e) => handleTimeChange(idx, 'start', e.target.value)}
                        className={`text-xs px-2 py-1 border rounded outline-none ${isDarkMode ? 'bg-stone-950 border-stone-800 text-stone-300' : 'bg-white border-stone-200 text-stone-700'}`}
                      />
                      <span className="text-stone-500 text-xs">to</span>
                      <input 
                        type="time" 
                        value={h.end}
                        onChange={(e) => handleTimeChange(idx, 'end', e.target.value)}
                        className={`text-xs px-2 py-1 border rounded outline-none ${isDarkMode ? 'bg-stone-950 border-stone-800 text-stone-300' : 'bg-white border-stone-200 text-stone-700'}`}
                      />
                    </div>
                  ) : (
                    <span className="text-xs font-bold tracking-widest text-stone-500 opacity-60 uppercase">Closed</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Blocked Dates */}
        <div className="space-y-4">
          <div className="flex items-center space-x-2 pb-2 border-b border-dashed border-stone-800/20 dark:border-stone-800/60">
            <Calendar className="w-4 h-4 text-pink-500" />
            <h3 className={`text-sm font-bold tracking-widest uppercase ${isDarkMode ? 'text-stone-300' : 'text-stone-700'}`}>Blocked Dates (Time Off)</h3>
          </div>
          
          <div className="flex items-center space-x-2">
            <input 
              type="date" 
              value={newBlockedDate}
              onChange={(e) => setNewBlockedDate(e.target.value)}
              className={`flex-1 px-3 py-2 text-sm border rounded-xl outline-none focus:border-pink-500 ${isDarkMode ? 'bg-stone-900 border-stone-800 text-stone-200' : 'bg-white border-stone-200 text-stone-800'}`}
            />
            <button 
              onClick={handleAddBlockedDate}
              disabled={!newBlockedDate}
              className="p-2.5 bg-pink-600 hover:bg-pink-700 text-white rounded-xl transition-colors disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <div className={`p-4 rounded-xl border min-h-[200px] max-h-[350px] overflow-y-auto ${isDarkMode ? 'bg-stone-900/50 border-stone-800' : 'bg-stone-50 border-stone-100'}`}>
            {settings.blockedDates.length === 0 ? (
              <p className="text-xs font-mono text-stone-500 text-center mt-4">No specific dates are currently blocked off.</p>
            ) : (
              <div className="flex flex-col space-y-2">
                {settings.blockedDates.map(date => (
                  <div key={date} className={`flex items-center justify-between p-2.5 rounded-lg border ${isDarkMode ? 'bg-stone-950 border-stone-800' : 'bg-white border-stone-200'}`}>
                    <span className={`text-sm font-mono ${isDarkMode ? 'text-stone-300' : 'text-stone-700'}`}>{new Date(date + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
                    <button 
                      onClick={() => handleRemoveBlockedDate(date)}
                      className="p-1.5 text-stone-400 hover:text-red-500 hover:bg-red-500/10 rounded-lg transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Deposit Settings */}
          <div className={`p-5 sm:p-6 rounded-2xl border ${isDarkMode ? 'bg-stone-900 border-stone-800' : 'bg-stone-50 border-stone-200'}`}>
            <div className="flex items-center space-x-2 mb-4">
              <Settings className="w-4 h-4 text-pink-500" />
              <h3 className={`font-bold uppercase tracking-widest text-xs ${isDarkMode ? 'text-stone-300' : 'text-stone-700'}`}>Deposit Amount</h3>
            </div>
            <div className="flex flex-col space-y-2 max-w-[200px]">
              <label className={`text-[10px] font-bold tracking-widest uppercase ${isDarkMode ? 'text-stone-400' : 'text-stone-500'}`}>
                Amount ($ CAD)
              </label>
              <input
                type="number"
                min="1"
                step="1"
                value={settings.depositAmount || ''}
                onChange={(e) => setSettings(prev => ({ ...prev, depositAmount: Number(e.target.value) }))}
                className={`border rounded-xl py-2 px-3 text-sm font-bold focus:ring-1 focus:ring-pink-500 outline-none transition-all ${
                  isDarkMode 
                    ? 'bg-stone-950 border-stone-800 text-stone-100' 
                    : 'bg-white border-stone-200 text-stone-800'
                }`}
              />
            </div>
          </div>
        </div>
        {/* Upcoming Appointments */}
        <div className="lg:col-span-2 mt-4 border-t border-dashed border-stone-800/20 dark:border-stone-800/60 pt-8">
          <div className="flex items-center space-x-2 pb-4">
            <User className="w-5 h-5 text-pink-500" />
            <h3 className={`text-lg font-serif font-bold ${isDarkMode ? 'text-stone-100' : 'text-stone-900'}`}>{showPast ? 'Past' : 'Upcoming'} Appointments</h3>
            <button onClick={() => setShowPast(!showPast)} className="ml-auto! text-xs font-semibold text-pink-500 hover:text-pink-600 cursor-pointer">
              {showPast ? `Show upcoming (${upcoming.length})` : `Show past (${past.length})`}
            </button>
          </div>
          
          {shown.length === 0 ? (
            <div className={`p-8 rounded-xl border text-center ${isDarkMode ? 'bg-stone-900/50 border-stone-800' : 'bg-stone-50 border-stone-100'}`}>
              <p className="text-sm font-mono text-stone-500">No {showPast ? 'past' : 'upcoming'} appointments.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {shown.map((app) => (
                <div key={app.id} className={`p-4 rounded-xl border relative ${isDarkMode ? 'bg-stone-900 border-stone-800' : 'bg-white border-stone-200'} ${app.status === 'cancelled' || app.status === 'no-show' ? 'opacity-50 grayscale' : ''}`}>
                  <button
                    onClick={() => {
                      if (window.confirm('Delete this appointment permanently?')) {
                        run(deleteDoc(doc(db, 'appointments', app.id)));
                      }
                    }}
                    className="absolute top-3 right-3 p-1.5 text-stone-400 hover:text-red-500 hover:bg-red-500/10 rounded-lg transition-colors"
                    title="Delete Permanently"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  <div className="space-y-1 mb-3 pr-8">
                    <div className="flex items-center space-x-2">
                      <p className={`font-bold ${isDarkMode ? 'text-stone-200' : 'text-stone-800'}`}>{app.customerName || (app as any).clientName}</p>
                      {app.status === 'awaiting-deposit' && <span className="text-[9px] font-bold tracking-wider px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-500 uppercase">Awaiting deposit</span>}
                      {app.status === 'cancelled' && <span className="text-[9px] font-bold tracking-wider px-1.5 py-0.5 rounded bg-red-500/10 text-red-500 uppercase">Cancelled</span>}
                      {app.status === 'no-show' && <span className="text-[9px] font-bold tracking-wider px-1.5 py-0.5 rounded bg-orange-500/10 text-orange-500 uppercase">No Show</span>}
                    </div>
                    <p className="text-xs font-mono text-pink-500">{app.customerPhone || (app as any).clientPhone}</p>
                    <p className="text-xs text-stone-500 break-all">{app.customerEmail}</p>
                  </div>
                  <div className="space-y-1 text-sm">
                    <p className={isDarkMode ? 'text-stone-400' : 'text-stone-600'}>
                      <span className="font-semibold text-stone-500 mr-2">Date:</span> {app.date}
                    </p>
                    <p className={isDarkMode ? 'text-stone-400' : 'text-stone-600'}>
                      <span className="font-semibold text-stone-500 mr-2">Time:</span> {app.timeSlot}
                    </p>
                    <p className={isDarkMode ? 'text-stone-400' : 'text-stone-600'}>
                      <span className="font-semibold text-stone-500 mr-2">Service:</span> {app.style?.name} ({app.selectedServiceOption?.label ?? 'Full Set'}){app.wantsWispySet ? ' + Wispy' : ''}
                    </p>
                    <p className={isDarkMode ? 'text-stone-400' : 'text-stone-600'}>
                      <span className="font-semibold text-stone-500 mr-2">Due:</span> {app.status === 'awaiting-deposit'
                        ? `$${app.totalPrice} ($${app.depositAmount ?? 25} deposit not received)`
                        : `$${app.totalPrice - (app.depositAmount ?? 25)} ($${app.depositAmount ?? 25} deposit paid)`}
                    </p>
                    {app.notes && (
                      <p className={`whitespace-pre-wrap break-words ${isDarkMode ? 'text-amber-300' : 'text-amber-700'}`}>
                        <span className="font-semibold mr-2">Notes:</span>{app.notes}
                      </p>
                    )}
                  </div>
                  <p className="mt-2 text-xs font-mono text-stone-500">{app.id}</p>
                  {app.status === 'awaiting-deposit' && (
                    <button
                      onClick={() => run(updateDoc(doc(db, 'appointments', app.id), { status: 'confirmed', depositReceivedAt: new Date().toISOString() }))}
                      className="mt-4 w-full flex items-center justify-center gap-1.5 py-2.5 text-xs font-bold rounded bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                    >
                      <Check className="w-4 h-4" /> Deposit received
                    </button>
                  )}
                  {(!app.status || app.status === 'confirmed' || app.status === 'awaiting-deposit') && (
                    <div className="flex items-center space-x-2 mt-4 pt-4 border-t border-dashed border-stone-800/20 dark:border-stone-800/60">
                      <button
                        onClick={() => {
                          if (window.confirm('Cancel this appointment? The client is not notified automatically.')) {
                            run(updateDoc(doc(db, 'appointments', app.id), { status: 'cancelled' }));
                          }
                        }}
                        className="flex-1 py-1.5 text-[10px] font-bold tracking-widest uppercase rounded bg-stone-100 hover:bg-stone-200 text-stone-700 dark:bg-stone-800 dark:hover:bg-stone-700 dark:text-stone-300 transition-colors"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={() => run(updateDoc(doc(db, 'appointments', app.id), { status: 'no-show' }))}
                        className="flex-1 py-1.5 text-[10px] font-bold tracking-widest uppercase rounded bg-orange-100 hover:bg-orange-200 text-orange-700 dark:bg-orange-950 dark:hover:bg-orange-900 dark:text-orange-400 transition-colors"
                      >
                        No Show
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Reviews waiting for approval, and published ones */}
        <div className="lg:col-span-2 border-t border-dashed border-stone-500/30 pt-8">
          <div className="flex items-center space-x-2 pb-4">
            <Star className="w-5 h-5 text-pink-500" />
            <h3 className={`text-lg font-serif font-bold ${isDarkMode ? 'text-stone-100' : 'text-stone-900'}`}>
              Reviews ({reviews.filter((r) => r.status === 'pending').length} waiting)
            </h3>
          </div>
          {reviews.length === 0 && <p className="text-sm text-stone-500">No reviews yet.</p>}
          <div className="space-y-3">
            {reviews.map((r) => (
              <div key={r.id} className={`flex flex-col sm:flex-row sm:items-start gap-3 p-4 rounded-xl border ${isDarkMode ? 'bg-stone-900 border-stone-800' : 'bg-white border-stone-200'}`}>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold">{r.name} <span className="font-normal text-pink-500">{r.rating}/5 · {r.service}</span></p>
                  <p className={`mt-1 text-sm break-words ${isDarkMode ? 'text-stone-400' : 'text-stone-600'}`}>{r.text}</p>
                </div>
                <div className="flex items-center gap-2">
                  {r.status === 'pending' ? (
                    <button onClick={() => run(updateDoc(doc(db, 'reviews', r.id), { status: 'approved' }))} className="flex items-center gap-1 px-3 py-1.5 text-xs font-bold rounded bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer">
                      <Check className="w-3.5 h-3.5" /> Publish
                    </button>
                  ) : (
                    <button onClick={() => run(updateDoc(doc(db, 'reviews', r.id), { status: 'pending' }))} className="px-3 py-1.5 text-xs font-bold rounded border border-stone-500/40 cursor-pointer">Hide</button>
                  )}
                  <button onClick={() => window.confirm('Delete this review permanently?') && run(deleteDoc(doc(db, 'reviews', r.id)))} aria-label="Delete review" className="p-1.5 text-stone-400 hover:text-red-500 cursor-pointer">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
