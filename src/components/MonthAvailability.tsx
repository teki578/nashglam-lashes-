import React, { useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { TIMEZONE, getDayHours, type DayHours, type Settings } from '../../shared/schedule.js';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const shortTime = (t: string) => {
  const [h, m] = t.split(':').map(Number);
  return `${h % 12 || 12}${m ? `:${String(m).padStart(2, '0')}` : ''}${h >= 12 ? 'pm' : 'am'}`;
};

interface Props {
  settings: Settings;
  onChange: (update: (prev: Settings) => Settings) => void;
  bookings: Record<string, number>; // active bookings per YYYY-MM-DD
  isDarkMode: boolean;
  children: React.ReactNode; // the save button
}

/** Month view where the owner picks days and opens or closes them together. */
export default function MonthAvailability({ settings, onChange, bookings, isDarkMode, children }: Props) {
  const today = new Date().toLocaleDateString('en-CA', { timeZone: TIMEZONE });
  const [month, setMonth] = useState(today.slice(0, 7));
  const [selected, setSelected] = useState<string[]>([]);
  const [start, setStart] = useState('09:00');
  const [end, setEnd] = useState('20:00');

  const [year, monthNo] = month.split('-').map(Number);
  const firstWeekday = new Date(Date.UTC(year, monthNo - 1, 1)).getUTCDay();
  const dayCount = new Date(Date.UTC(year, monthNo, 0)).getUTCDate();
  const keys = Array.from({ length: dayCount }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`);
  const editable = keys.filter((k) => k >= today);
  const bookedDays = selected.filter((k) => bookings[k]).length;

  const goTo = (step: number) => {
    setMonth(new Date(Date.UTC(year, monthNo - 1 + step, 1)).toISOString().slice(0, 7));
    setSelected([]);
  };

  // Selects the given days, or unselects them when all are already selected.
  const toggle = (days: string[]) => setSelected((prev) => (
    days.every((d) => prev.includes(d)) ? prev.filter((d) => !days.includes(d)) : [...new Set([...prev, ...days])]
  ));

  /** hours: custom hours, 'closed', or 'weekly' to follow the weekly hours again. */
  const apply = (hours: DayHours | 'closed' | 'weekly') => {
    onChange((prev) => {
      const dateHours = { ...prev.dateHours };
      for (const k of selected) {
        if (typeof hours === 'object') dateHours[k] = hours;
        else delete dateHours[k];
      }
      const others = prev.blockedDates.filter((d) => !selected.includes(d));
      return { ...prev, dateHours, blockedDates: hours === 'closed' ? [...others, ...selected].sort() : others };
    });
    setSelected([]);
  };

  const border = isDarkMode ? 'border-stone-800' : 'border-stone-200';
  const field = `text-sm px-2 py-2 border rounded-lg outline-none focus:border-pink-500 ${isDarkMode ? 'bg-stone-950 border-stone-800 text-stone-200' : 'bg-white border-stone-200 text-stone-800'}`;
  const plain = `px-4 py-2.5 text-xs font-bold rounded-lg border cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${isDarkMode ? 'border-stone-700 text-stone-200 hover:bg-stone-800' : 'border-stone-300 text-stone-700 hover:bg-stone-100'}`;

  return (
    <div className="lg:col-span-2 space-y-4">
      <div className={`flex items-center space-x-2 pb-2 border-b border-dashed ${border}`}>
        <Calendar className="w-4 h-4 text-pink-500" />
        <h3 className={`text-sm font-bold tracking-widest uppercase ${isDarkMode ? 'text-stone-300' : 'text-stone-700'}`}>Monthly Availability</h3>
      </div>
      <p className="text-xs text-stone-500">
        Pick days, or a whole month, then open or close them below. Days you do not change follow your weekly hours.
      </p>

      <div className={`p-3 sm:p-5 rounded-2xl border ${border} ${isDarkMode ? 'bg-stone-900/50 text-stone-200' : 'bg-stone-50 text-stone-800'}`}>
        <div className="flex items-center justify-between gap-2 mb-4">
          <button type="button" aria-label="Previous month" disabled={month <= today.slice(0, 7)} onClick={() => goTo(-1)} className={plain}>
            <ChevronLeft className="w-4 h-4" />
          </button>
          <h4 className="font-serif text-lg font-bold" aria-live="polite">
            {new Date(Date.UTC(year, monthNo - 1, 1)).toLocaleDateString('en-CA', { month: 'long', year: 'numeric', timeZone: 'UTC' })}
          </h4>
          <button type="button" aria-label="Next month" onClick={() => goTo(1)} className={plain}>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-wrap gap-2 mb-3">
          <button type="button" onClick={() => setSelected(editable)} className={plain}>Select whole month</button>
          <button type="button" disabled={!selected.length} onClick={() => setSelected([])} className={plain}>Clear selection</button>
        </div>

        <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
          {WEEKDAYS.map((name, i) => (
            <button
              key={name}
              type="button"
              aria-label={`Select every ${name}`}
              onClick={() => toggle(editable.filter((k) => new Date(`${k}T00:00:00Z`).getUTCDay() === i))}
              className="py-1.5 text-[11px] font-bold text-pink-500 hover:underline cursor-pointer"
            >
              {name}
            </button>
          ))}
          {keys.map((k, i) => {
            const hours = getDayHours(k, settings);
            const isSelected = selected.includes(k);
            const custom = settings.blockedDates.includes(k) || !!settings.dateHours[k];
            const label = hours ? `${shortTime(hours.start)}–${shortTime(hours.end)}` : 'Closed';
            return (
              <button
                key={k}
                type="button"
                disabled={k < today}
                aria-pressed={isSelected}
                aria-label={`${k}, ${label}${bookings[k] ? `, ${bookings[k]} booked` : ''}`}
                onClick={() => toggle([k])}
                style={i === 0 ? { gridColumnStart: firstWeekday + 1 } : undefined}
                className={`min-h-16 p-1 sm:p-2 flex flex-col items-center sm:items-start rounded-lg border text-left cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed ${
                  isSelected ? 'border-pink-500 bg-pink-500/20' : `${custom ? 'border-amber-500/60' : border} ${isDarkMode ? 'bg-stone-950' : 'bg-white'}`
                }`}
              >
                <span className="text-sm font-bold">{i + 1}</span>
                <span className={`text-[9px] sm:text-[11px] leading-tight text-center sm:text-left ${hours ? 'text-emerald-500' : 'text-red-400'}`}>
                  {hours ? <>{shortTime(hours.start)}–<wbr />{shortTime(hours.end)}</> : 'Closed'}
                </span>
                {bookings[k] > 0 && <span className="text-[9px] sm:text-[10px] font-semibold text-pink-500">{bookings[k]} booked</span>}
              </button>
            );
          })}
        </div>

        <div className={`mt-4 pt-4 border-t ${border} space-y-3`}>
          <p className="text-sm font-semibold">
            {selected.length ? `${selected.length} day${selected.length > 1 ? 's' : ''} selected` : 'No days selected'}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <input type="time" aria-label="Opens at" value={start} onChange={(e) => setStart(e.target.value)} className={field} />
            <span className="text-xs text-stone-500">to</span>
            <input type="time" aria-label="Closes at" value={end} onChange={(e) => setEnd(e.target.value)} className={field} />
            <button
              type="button"
              disabled={!selected.length || !start || !(end > start)}
              onClick={() => apply({ open: true, start, end })}
              className="px-4 py-2.5 text-xs font-bold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Open with these hours
            </button>
            <button type="button" disabled={!selected.length} onClick={() => apply('closed')} className="px-4 py-2.5 text-xs font-bold rounded-lg bg-red-600 hover:bg-red-700 text-white cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed">
              Close these days
            </button>
            <button type="button" disabled={!selected.length} onClick={() => apply('weekly')} className={plain}>Use weekly hours</button>
          </div>
          {bookedDays > 0 && (
            <p className="text-xs text-amber-500">
              {bookedDays} selected day{bookedDays > 1 ? 's have' : ' has'} bookings. Changing the hours does not cancel them.
            </p>
          )}
          <p className="text-xs text-stone-500">An orange border marks a day that differs from your weekly hours. Press Save Changes when you are done.</p>
          {children}
        </div>
      </div>
    </div>
  );
}
