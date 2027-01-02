import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { THEMES, normalizeTheme } from '../shared/themes.js';

test('unknown themes fall back to normal', () => {
  assert.equal(normalizeTheme('christmas'), 'christmas');
  for (const bad of [undefined, null, 'x', {}]) assert.equal(normalizeTheme(bad), 'normal');
});

test('every seasonal theme has colours', () => {
  const css = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8');
  for (const { id } of THEMES) if (id !== 'normal') assert.ok(css.includes(`[data-theme='${id}']`), id);
});
