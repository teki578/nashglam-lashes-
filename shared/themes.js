// Seasonal looks the owner can switch on in the dashboard. The colours are in
// src/index.css and the greetings in src/i18n/translations.ts.

/** @typedef {'normal' | 'newyear' | 'valentine' | 'spring' | 'halloween' | 'christmas'} ThemeId */

/** @type {{ id: ThemeId, label: string, icon: string, falling: string[] }[]} */
export const THEMES = [
  { id: 'normal', label: 'Normal', icon: '💗', falling: [] },
  { id: 'newyear', label: "New Year's", icon: '🎉', falling: ['✨', '🎉', '⭐'] },
  { id: 'valentine', label: "Valentine's Day", icon: '💘', falling: ['❤️', '💕'] },
  { id: 'spring', label: 'Spring / Easter', icon: '🌸', falling: ['🌸', '🌷'] },
  { id: 'halloween', label: 'Halloween', icon: '🎃', falling: ['🎃', '🦇', '👻'] },
  { id: 'christmas', label: 'Christmas', icon: '🎄', falling: ['❄️', '❄️', '🎁'] },
];

/** Anything unknown becomes the normal look. @param {any} id @returns {ThemeId} */
export const normalizeTheme = (id) => THEMES.find((t) => t.id === id)?.id ?? 'normal';
