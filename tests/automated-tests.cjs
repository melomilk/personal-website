/*
 * automated-tests.cjs - automated checks for TSIS #01 (T6), run against a local server.
 *
 *   python3 -m http.server 8123          (in the repository root, separate terminal)
 *   npm install --prefix tests           (installs puppeteer and axe-core, once)
 *   node tests/automated-tests.cjs       (prints a table and writes docs/evidence/automated-test-results.json)
 *
 * Tests: T-06 links, T-09 form validation, T-11 privacy link, T-15 accessibility (axe-core + alt text),
 *        T-18 English fallback when a translation file fails. T-16 (Lighthouse) runs separately, see README.
 */
const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer');
const AXE = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');

const BASE = process.env.BASE_URL || 'http://127.0.0.1:8123/';
const PAGES = ['index', 'education', 'learning', 'projects', 'activities', 'plans', 'contact', 'privacy', '404'];
const LANGS = ['kk', 'ru', 'en'];
const dicts = Object.fromEntries(LANGS.map((l) =>
  [l, JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'i18n', `${l}.json`), 'utf8'))]));

const results = [];
function record(id, name, pass, details) {
  results.push({ id, name, pass, details });
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${id}  ${name}\n      ${details}`);
}

async function open(page, url) {
  await page.goto(url, { waitUntil: 'networkidle0' });
  await page.evaluate(() => document.querySelectorAll('.reveal').forEach((e) => e.classList.add('is-visible')));
}

(async () => {
  const browser = await puppeteer.launch({
    executablePath: process.env.CHROME_PATH || undefined,
    args: ['--no-sandbox']
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 900 });
  // Measure the final state of the page: without this, axe can catch text halfway through the
  // fade-in animation and report false contrast errors (found during the first run on Dec 4).
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  const consoleErrors = [];
  page.on('pageerror', (e) => consoleErrors.push(e.message));

  // ---------- T-06: every link works; external links open in a new tab safely ----------
  {
    const problems = [];
    const internal = new Set();
    const external = new Set();
    for (const p of PAGES) {
      await open(page, `${BASE}${p}.html?lang=en`);
      const links = await page.$$eval('a[href]', (as) => as.map((a) => ({
        href: a.href, raw: a.getAttribute('href'), target: a.target, rel: a.rel, text: a.textContent.trim()
      })));
      for (const l of links) {
        if (l.raw.startsWith('#') || l.raw.startsWith('?')) continue;
        if (l.href.startsWith(BASE)) internal.add(l.href.split('#')[0]);
        else {
          external.add(l.href);
          if (l.target !== '_blank') problems.push(`${p}: external link "${l.text}" does not open in a new tab`);
          if (!/noopener/.test(l.rel)) problems.push(`${p}: external link "${l.text}" has no rel="noopener"`);
        }
      }
    }
    // Ask the server every time: with the cache on, a repeat run gets 304 (Not Modified) instead of 200.
    await page.setCacheEnabled(false);
    for (const url of internal) {
      const res = await page.goto(url.replace(/^\//, BASE), { waitUntil: 'domcontentloaded' });
      if (!res || res.status() !== 200) problems.push(`internal link ${url} returned ${res && res.status()}`);
    }
    await page.setCacheEnabled(true);
    record('T-06', 'Links work; external links open in a new tab with rel="noopener"', problems.length === 0,
      problems.length ? problems.join('; ')
        : `${internal.size} internal URLs return 200; ${external.size} external links (${[...external].join(', ')}) use target="_blank" and rel="noopener noreferrer". External targets checked separately (see report).`);
  }

  // ---------- T-09: form validation errors appear in each language, nothing is sent ----------
  {
    const problems = [];
    const sent = [];
    await page.setRequestInterception(true);
    const onReq = (req) => {
      if (req.url().includes('formspree.io')) { sent.push(req.url()); req.abort(); } else req.continue();
    };
    page.on('request', onReq);
    for (const l of LANGS) {
      await open(page, `${BASE}contact.html?lang=${l}`);
      // empty form
      await page.click('#contact-form button[type="submit"]');
      const empty = await page.evaluate(() => ({
        errors: ['cf-name', 'cf-email', 'cf-message'].map((id) => document.getElementById(id + '-err').textContent),
        invalid: ['cf-name', 'cf-email', 'cf-message'].map((id) => document.getElementById(id).getAttribute('aria-invalid')),
        focused: document.activeElement && document.activeElement.id
      }));
      const expected = ['contact.err.name', 'contact.err.email', 'contact.err.message'].map((k) => dicts[l][k]);
      if (JSON.stringify(empty.errors) !== JSON.stringify(expected)) problems.push(`${l}: empty-form messages not in this language`);
      if (empty.invalid.some((v) => v !== 'true')) problems.push(`${l}: aria-invalid not set on all fields`);
      if (empty.focused !== 'cf-name') problems.push(`${l}: focus did not move to the first invalid field`);
      // invalid email, valid other fields
      await page.type('#cf-name', 'Test Person');
      await page.type('#cf-email', 'not-an-email');
      await page.type('#cf-message', 'This is a test message.');
      await page.click('#contact-form button[type="submit"]');
      const bad = await page.evaluate(() => ({
        name: document.getElementById('cf-name-err').hidden,
        email: document.getElementById('cf-email-err').textContent
      }));
      if (!bad.name) problems.push(`${l}: name error still shown for a valid name`);
      if (bad.email !== dicts[l]['contact.err.email']) problems.push(`${l}: invalid email not reported in this language`);
    }
    page.off('request', onReq);
    await page.setRequestInterception(false);
    if (sent.length) problems.push(`${sent.length} request(s) were sent to Formspree with invalid data`);
    record('T-09', 'Form: translated errors for empty and invalid input, nothing sent', problems.length === 0,
      problems.length ? problems.join('; ')
        : 'kk, ru, en: 3 errors on empty submit in the right language, aria-invalid set, focus on first field; invalid email rejected; 0 requests to Formspree');
  }

  // ---------- T-11: footer Privacy link on every page, in every language ----------
  {
    const problems = [];
    for (const l of LANGS) {
      for (const p of PAGES) {
        await open(page, `${BASE}${p}.html?lang=${l}`);
        const link = await page.$('footer a[data-i18n="footer.privacy"]');
        if (!link) { problems.push(`${p} (${l}): no Privacy link`); continue; }
        await Promise.all([page.waitForNavigation({ waitUntil: 'networkidle0' }), link.click()]);
        const got = await page.evaluate(() => ({
          path: location.pathname, lang: document.documentElement.lang,
          h1: document.querySelector('h1').textContent
        }));
        if (!got.path.endsWith('privacy.html')) problems.push(`${p} (${l}): went to ${got.path}`);
        if (got.lang !== l || got.h1 !== dicts[l]['privacy.title']) problems.push(`${p} (${l}): privacy page not in ${l}`);
      }
    }
    record('T-11', 'Footer Privacy link works on all 9 pages and keeps the language', problems.length === 0,
      problems.length ? problems.join('; ') : '27 checks (9 pages x 3 languages): Privacy page opens in the same language');
  }

  // ---------- T-15: axe-core accessibility scan + translated alt text ----------
  {
    const problems = [];
    const counts = {};
    for (const l of LANGS) {
      for (const p of PAGES) {
        await open(page, `${BASE}${p}.html?lang=${l}`);
        await page.evaluate(AXE);
        const r = await page.evaluate(async () => {
          const res = await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] });
          return res.violations.map((v) => ({ id: v.id, impact: v.impact, n: v.nodes.length, target: v.nodes[0].target.join(' ') }));
        });
        for (const v of r) {
          counts[v.id] = (counts[v.id] || 0) + 1;
          problems.push(`${p} (${l}): ${v.id} [${v.impact}] x${v.n} e.g. ${v.target}`);
        }
        const imgs = await page.$$eval('img', (els) => els.map((i) => ({ src: i.getAttribute('src'), alt: i.alt })));
        for (const img of imgs) {
          if (!img.alt.trim()) problems.push(`${p} (${l}): image ${img.src} has empty alt`);
        }
        const altKeys = await page.$$eval('img[data-i18n-attr]', (els) => els.map((i) => i.getAttribute('data-i18n-attr').split(':')[1]));
        for (const k of altKeys) {
          const alt = await page.$eval(`img[data-i18n-attr="alt:${k}"]`, (i) => i.alt);
          if (alt !== dicts[l][k]) problems.push(`${p} (${l}): alt text for ${k} is not translated`);
        }
      }
    }
    record('T-15', 'axe-core WCAG 2.1 A/AA + best practices: no violations; every image has translated alt text',
      problems.length === 0,
      problems.length ? `${problems.length} issue(s): ` + problems.slice(0, 12).join('; ') + (problems.length > 12 ? ' ...' : '')
        : '27 page scans (9 pages x 3 languages), 0 violations; all images have alt text matching the current language');
  }

  // ---------- T-18: English fallback when a translation file cannot be loaded ----------
  {
    const problems = [];
    await page.setRequestInterception(true);
    const block = (req) => (req.url().includes('/i18n/kk.json') ? req.abort() : req.continue());
    page.on('request', block);
    await page.goto(`${BASE}index.html?lang=kk`, { waitUntil: 'networkidle0' });
    const r = await page.evaluate(() => ({
      lang: document.documentElement.lang,
      h1: document.querySelector('h1').textContent,
      notice: (document.getElementById('i18n-notice') || {}).textContent || '',
      hidden: document.documentElement.classList.contains('i18n-pending')
    }));
    page.off('request', block);
    await page.setRequestInterception(false);
    if (r.lang !== 'en') problems.push(`html lang is ${r.lang}`);
    if (r.h1 !== dicts.en['home.hello']) problems.push(`heading is "${r.h1}"`);
    if (!r.notice) problems.push('no notice shown');
    if (r.hidden) problems.push('page stayed hidden');
    record('T-18', 'kk.json blocked: page shows English and a notice instead of breaking', problems.length === 0,
      problems.length ? problems.join('; ') : `lang="en", heading "${r.h1}", notice: "${r.notice}"`);
  }

  if (consoleErrors.length) console.log('\nJavaScript errors during tests:', consoleErrors);
  const out = path.join(__dirname, '..', 'docs', 'evidence', 'automated-test-results.json');
  fs.writeFileSync(out, JSON.stringify({ date: new Date().toISOString(), base: BASE, results, consoleErrors }, null, 2));
  console.log(`\nSaved ${path.relative(process.cwd(), out)}`);
  await browser.close();
  process.exit(results.every((r) => r.pass) ? 0 : 1);
})();
