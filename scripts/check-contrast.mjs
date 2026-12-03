// Checks WCAG 2.1 contrast for every colour pair the design system uses.
// Reads the tokens from app/globals.css, so it stays in sync with the CSS.
// Run: npm run check:contrast   (exits 1 if any pair fails)

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const cssPath = fileURLToPath(new URL('../app/globals.css', import.meta.url));
const css = readFileSync(cssPath, 'utf8');
const root = css.match(/:root\s*\{([\s\S]*?)\n\}/)?.[1] ?? '';

const raw = {};
for (const m of root.matchAll(/--([\w-]+):\s*([^;]+);/g)) raw[m[1]] = m[2].trim();

function resolve(name, seen = new Set()) {
  if (seen.has(name)) throw new Error(`Circular token: --${name}`);
  seen.add(name);
  const v = raw[name];
  if (v === undefined) throw new Error(`Unknown token: --${name}`);
  const ref = v.match(/^var\(--([\w-]+)\)$/);
  return ref ? resolve(ref[1], seen) : v;
}

function luminance(hex) {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function ratio(fg, bg) {
  const [a, b] = [luminance(fg), luminance(bg)].sort((x, y) => y - x);
  return (a + 0.05) / (b + 0.05);
}

// [foreground token, background token, minimum ratio, where it is used]
// 4.5 = normal text (WCAG 1.4.3). 3 = large text, icons and UI component boundaries (1.4.3, 1.4.11).
const TEXT = 4.5;
const UI = 3;
const pairs = [
  ['ink', 'bg', TEXT, 'Headings and strong text on the page'],
  ['ink', 'surface', TEXT, 'Headings and strong text in cards'],
  ['body', 'bg', TEXT, 'Body text on the page'],
  ['body', 'surface', TEXT, 'Body text in cards'],
  ['body', 'track', TEXT, 'Segmented control, unselected'],
  ['muted', 'bg', TEXT, 'Small print on the page'],
  ['muted', 'surface', TEXT, 'Labels, table headers, eyebrows in cards'],
  ['green', 'bg', TEXT, 'Links and active tab on the page'],
  ['green', 'surface', TEXT, 'Links and secondary buttons in cards'],
  ['green', 'green-tint', TEXT, 'Active nav link, done step'],
  ['green-dark', 'green-tint', TEXT, 'Text in green callouts, green pill'],
  ['ink', 'green-tint', TEXT, 'Import drop box label while a file is over it'],
  ['body', 'green-tint', TEXT, 'Import drop box file name while a file is over it'],
  ['muted', 'green-tint', TEXT, 'Import drop box hint while a file is over it'],
  ['text-inverse', 'green', TEXT, 'Primary button, selected option, current step, Strong pill'],
  ['text-inverse', 'green-dark', TEXT, 'Primary button hover'],
  ['text-inverse', 'ink', TEXT, 'Mockup banner'],
  ['amber-ink', 'amber-box', TEXT, 'Warning notices and callouts'],
  ['amber-ink', 'amber-bg', TEXT, 'Amber pill (Emerging, Not answered)'],
  ['amber-muted', 'amber-box', TEXT, 'Secondary text in warning callout'],
  ['ink', 'amber-box', TEXT, 'Strong text in warning callout'],
  ['red-ink', 'red-bg', TEXT, 'Red pill (Not ready, To source)'],
  ['red-ink', 'red-box', TEXT, 'Error notices'],
  ['ink', 'red-box', TEXT, 'Strong text in error notices'],
  ['red-ink', 'surface', TEXT, 'Field errors, failed save status in cards'],
  ['red-ink', 'bg', TEXT, 'Failed save status on the page'],
  ['text-inverse', 'red-ink', TEXT, 'Danger button (Delete, Leave and discard)'],
  ['text-inverse', 'red-ink-dark', TEXT, 'Danger button hover'],
  ['muted', 'track', TEXT, 'Disabled button'],
  ['muted', 'code-bg', TEXT, 'Mockup state switcher label'],
  ['ink', 'code-bg', TEXT, 'Formula block'],
  ['field-line', 'surface', UI, 'Input, option and chip borders'],
  ['field-line', 'bg', UI, 'Chip borders on the page background'],
  ['amber-ink', 'amber-box', UI, 'Warning icons'],
  ['red-ink', 'surface', UI, 'Invalid input border'],
  ['red-ink', 'red-box', UI, 'Error icons'],
  ['green', 'surface', UI, 'Brand icons, selected option border'],
  ['ink', 'band-not-ready', UI, 'Score marker on the not-ready band (Scorecard)'],
  ['ink', 'band-emerging', UI, 'Score marker on the emerging band (Scorecard)'],
  ['ink', 'band-good', UI, 'Score marker on the good band (Scorecard)'],
  ['surface', 'band-strong', UI, 'Score marker outline on the strong band (Scorecard)'],
  ['focus', 'surface', UI, 'Focus ring on cards'],
  ['focus', 'bg', UI, 'Focus ring on the page'],
  // The ring is drawn 2px outside the element (outline-offset), so it sits on what
  // surrounds the element (page, card or callout), never on the button's own colour.
  ['focus', 'green-tint', UI, 'Focus ring inside green callouts'],
  ['focus', 'amber-box', UI, 'Focus ring inside warning callouts'],
];

let failed = 0;
const rows = pairs.map(([fg, bg, min, where]) => {
  const r = ratio(resolve(fg), resolve(bg));
  const ok = r >= min;
  if (!ok) failed += 1;
  return { pass: ok ? 'PASS' : 'FAIL', ratio: r.toFixed(2), min, fg: `--${fg}`, bg: `--${bg}`, where };
});

console.table(rows);
if (failed) {
  console.error(`${failed} of ${pairs.length} colour pairs fail WCAG 2.1 AA.`);
  process.exit(1);
}
console.log(`All ${pairs.length} colour pairs pass WCAG 2.1 AA.`);
