#!/usr/bin/env node
// i18n-sync.mjs - keeps the three translation files and the HTML pages consistent.
//
//   node tools/i18n-sync.mjs check   -> reports problems, exits with code 1 if any
//   node tools/i18n-sync.mjs fill    -> copies English text from i18n/en.json into the HTML
//                                       (the HTML keeps English as fallback text, see NFR-10)
//
// Rules the pages follow so this script can work without an HTML parser:
//   - a translated element contains plain text only: <p data-i18n="key">text</p>
//   - translated attributes are listed as data-i18n-attr="attr:key;attr2:key2"
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const LANGS = ['en', 'ru', 'kk'];
const dicts = Object.fromEntries(
  LANGS.map((l) => [l, JSON.parse(readFileSync(join(ROOT, 'i18n', `${l}.json`), 'utf8'))])
);
const pages = readdirSync(ROOT).filter((f) => f.endsWith('.html'));

const TEXT_RE = /(<([a-z0-9]+)\b[^>]*?\sdata-i18n="([^"]+)"[^>]*>)([^<]*)(<\/\2>)/g;
const ATTR_TAG_RE = /<[a-z0-9]+\b[^>]*\sdata-i18n-attr="([^"]+)"[^>]*>/g;

const escText = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escAttr = (s) => escText(s).replace(/"/g, '&quot;');
const unesc = (s) =>
  s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
const norm = (s) => s.replace(/\s+/g, ' ').trim();
const attrPairs = (spec) =>
  spec.split(';').filter(Boolean).map((p) => {
    const i = p.indexOf(':');
    return [p.slice(0, i).trim(), p.slice(i + 1).trim()];
  });

function usedKeys(html) {
  const keys = [];
  for (const m of html.matchAll(TEXT_RE)) keys.push({ key: m[3], text: unesc(m[4]) });
  for (const m of html.matchAll(ATTR_TAG_RE)) {
    for (const [attr, key] of attrPairs(m[1])) {
      const v = m[0].match(new RegExp(`\\s${attr}="([^"]*)"`));
      keys.push({ key, text: v ? unesc(v[1]) : null, attr });
    }
  }
  return keys;
}

function check() {
  const problems = [];
  // 1. the three files must have exactly the same keys and no empty values
  const enKeys = Object.keys(dicts.en);
  for (const l of LANGS) {
    for (const k of enKeys) if (!(k in dicts[l])) problems.push(`${l}.json is missing "${k}"`);
    for (const [k, v] of Object.entries(dicts[l])) {
      if (!(k in dicts.en)) problems.push(`${l}.json has extra key "${k}"`);
      if (typeof v !== 'string' || !v.trim()) problems.push(`${l}.json: "${k}" is empty`);
    }
  }
  // 2. every key used in a page must exist, and the English fallback must match en.json
  const seen = new Set();
  let elements = 0;
  for (const page of pages) {
    const html = readFileSync(join(ROOT, page), 'utf8');
    if (/data-i18n="[^"]+"[^>]*>[^<]*<(?!\/)/.test(html))
      problems.push(`${page}: a data-i18n element contains child tags (must be plain text)`);
    for (const { key, text, attr } of usedKeys(html)) {
      elements++;
      seen.add(key);
      if (!(key in dicts.en)) { problems.push(`${page}: unknown key "${key}"`); continue; }
      if (text === null) problems.push(`${page}: attribute ${attr} for "${key}" is missing`);
      else if (norm(text) !== norm(dicts.en[key]))
        problems.push(`${page}: fallback text for "${key}" differs from en.json (run "fill")`);
    }
  }
  // 3. keys nobody uses are reported as a warning only
  const unused = enKeys.filter((k) => !seen.has(k));
  console.log(`Pages: ${pages.length}, translated elements/attributes: ${elements}, keys: ${enKeys.length}`);
  if (unused.length) console.log(`Warning: unused keys: ${unused.join(', ')}`);
  if (problems.length) {
    console.log(`\n${problems.length} problem(s):`);
    problems.forEach((p) => console.log(' - ' + p));
    process.exit(1);
  }
  console.log('OK: all pages and all three languages are consistent.');
}

function fill() {
  for (const page of pages) {
    const path = join(ROOT, page);
    let html = readFileSync(path, 'utf8');
    html = html.replace(TEXT_RE, (all, open, tag, key, _text, close) =>
      key in dicts.en ? open + escText(dicts.en[key]) + close : all
    );
    html = html.replace(ATTR_TAG_RE, (tagHtml, spec) => {
      let out = tagHtml;
      for (const [attr, key] of attrPairs(spec)) {
        if (!(key in dicts.en)) continue;
        const value = `${attr}="${escAttr(dicts.en[key])}"`;
        const re = new RegExp(`\\s${attr}="[^"]*"`);
        out = re.test(out) ? out.replace(re, ' ' + value) : out.replace(/\s*\/?>$/, (end) => ` ${value}${end}`);
      }
      return out;
    });
    writeFileSync(path, html);
  }
  console.log(`Filled English fallback text in ${pages.length} pages.`);
}

const cmd = process.argv[2];
if (cmd === 'fill') fill();
else if (cmd === 'check') check();
else {
  console.log('Usage: node tools/i18n-sync.mjs check|fill');
  process.exit(2);
}
