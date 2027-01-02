import React from 'react';
import { THEMES, type ThemeId } from '../../shared/themes.js';

const COUNT = 16;

/** Slowly falling seasonal icons behind the hero text. Purely decorative. */
export default function ThemeDecorations({ theme }: { theme: ThemeId }) {
  const falling = THEMES.find((t) => t.id === theme)?.falling ?? [];
  if (!falling.length) return null;
  return (
    <div aria-hidden="true" className="theme-falling absolute inset-0 z-10 overflow-hidden pointer-events-none">
      {Array.from({ length: COUNT }, (_, i) => (
        <span
          key={i}
          style={{
            left: `${(i * 37 + 5) % 100}%`,
            fontSize: `${14 + ((i * 7) % 14)}px`,
            animationDuration: `${12 + ((i * 5) % 9)}s`,
            animationDelay: `-${(i * 11) % 20}s`,
          }}
        >
          {falling[i % falling.length]}
        </span>
      ))}
    </div>
  );
}
