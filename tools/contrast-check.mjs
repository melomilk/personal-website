#!/usr/bin/env node
// contrast-check.mjs - checks that every text color pair used on the site meets WCAG AA (NFR-03).
// Reads the CSS variables from assets/css/style.css, so it stays correct when the palette changes.
//   node tools/contrast-check.mjs
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'assets/css/style.css'), 'utf8');
const vars = Object.fromEntries([...css.matchAll(/--([a-z0-9-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1], m[2]]));
const color = (name) => (name.startsWith('#') ? name : vars[name]);

function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const ratio = (a, b) => {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
};

// [text color, background, where it is used, minimum ratio]
const pairs = [
  ['text', 'bg', 'body text on page', 4.5],
  ['muted', 'bg', 'paragraphs on page', 4.5],
  ['text', 'surface', 'text in cards', 4.5],
  ['muted', 'surface', 'paragraphs in cards', 4.5],
  ['accent', 'bg', 'links, logo, active menu item', 4.5],
  ['accent', 'surface', 'organisation lines in cards', 4.5],
  ['#ffffff', 'accent-strong', 'buttons, year badges, active language', 4.5],
  ['text', 'mint-soft', 'tags and footer text', 4.5],
  ['muted', 'mint-soft', 'footer copyright', 4.5],
  ['accent', 'mint-soft', 'footer links', 4.5],
  ['text', 'surface-2', 'text typed in form fields', 4.5],
  ['error', 'surface', 'form error messages', 4.5],
  ['ok', 'surface', 'form success message', 4.5],
];

let failed = 0;
for (const [fg, bg, where, min] of pairs) {
  const r = ratio(color(fg), color(bg));
  const ok = r >= min;
  if (!ok) failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${r.toFixed(2).padStart(5)}:1  ${fg} on ${bg}  (${where})`);
}
console.log(failed ? `\n${failed} pair(s) below WCAG AA` : '\nAll text color pairs meet WCAG AA (4.5:1).');
process.exit(failed ? 1 : 0);
