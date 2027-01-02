import React from 'react';
import { Palette } from 'lucide-react';
import { THEMES, type ThemeId } from '../../shared/themes.js';

interface Props {
  theme: ThemeId;
  onPick: (theme: ThemeId) => void;
  disabled: boolean;
  isDarkMode: boolean;
}

export default function ThemePicker({ theme, onPick, disabled, isDarkMode }: Props) {
  return (
    <div className="lg:col-span-2 space-y-4">
      <div className={`flex items-center space-x-2 pb-2 border-b border-dashed ${isDarkMode ? 'border-stone-800' : 'border-stone-200'}`}>
        <Palette className="w-4 h-4 text-pink-500" />
        <h3 className={`text-sm font-bold tracking-widest uppercase ${isDarkMode ? 'text-stone-300' : 'text-stone-700'}`}>Website Theme</h3>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
        {THEMES.map((option) => (
          <button
            key={option.id}
            type="button"
            disabled={disabled}
            aria-pressed={theme === option.id}
            onClick={() => onPick(option.id)}
            className={`p-3 rounded-xl border-2 text-sm font-semibold cursor-pointer disabled:opacity-50 ${
              theme === option.id ? 'border-pink-500 bg-pink-500/10' : isDarkMode ? 'border-stone-800 hover:border-stone-600' : 'border-stone-200 hover:border-stone-400'
            } ${isDarkMode ? 'text-stone-200' : 'text-stone-800'}`}
          >
            <span aria-hidden="true" className="block text-2xl mb-1">{option.icon}</span>
            {option.label}
          </button>
        ))}
      </div>
      <p className="text-xs text-stone-500">Saved as soon as you click. Visitors see it within a minute, when they open or refresh the site.</p>
    </div>
  );
}
