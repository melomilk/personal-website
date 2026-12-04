// lighthouse.mjs - T-16: Lighthouse mobile scores for three pages (NFR-03 accessibility >= 90, NFR-06 performance >= 85).
//   node tests/lighthouse.mjs                      (local server on 127.0.0.1:8123 must be running)
//   BASE_URL=https://milanapak.free.nf/ node tests/lighthouse.mjs
import { writeFileSync } from 'node:fs';
import lighthouse from 'lighthouse';
import * as chromeLauncher from 'chrome-launcher';

const BASE = process.env.BASE_URL || 'http://127.0.0.1:8123/';
const URLS = ['index.html?lang=kk', 'projects.html?lang=ru', 'contact.html?lang=en'];
const chrome = await chromeLauncher.launch({ chromeFlags: ['--headless=new', '--no-sandbox'] });
const rows = [];
for (const u of URLS) {
  const { lhr } = await lighthouse(BASE + u, {
    port: chrome.port, output: 'json', logLevel: 'error', formFactor: 'mobile',
    onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo']
  });
  const s = (k) => Math.round(lhr.categories[k].score * 100);
  const row = { page: u, performance: s('performance'), accessibility: s('accessibility'),
    bestPractices: s('best-practices'), seo: s('seo'),
    lcp: lhr.audits['largest-contentful-paint'].displayValue, cls: lhr.audits['cumulative-layout-shift'].displayValue,
    failedA11y: Object.values(lhr.audits).filter((a) => a.score === 0 && lhr.categories.accessibility.auditRefs.some((r) => r.id === a.id)).map((a) => a.id) };
  rows.push(row);
  console.log(`${u.padEnd(24)} perf ${row.performance}  a11y ${row.accessibility}  best ${row.bestPractices}  seo ${row.seo}  LCP ${row.lcp}  CLS ${row.cls}  ${row.failedA11y.join(', ')}`);
}
await chrome.kill();
writeFileSync(new URL('../docs/evidence/lighthouse-results.json', import.meta.url), JSON.stringify({ date: new Date().toISOString(), base: BASE, rows }, null, 2));
const ok = rows.every((r) => r.performance >= 85 && r.accessibility >= 90);
console.log(ok ? '\nT-16 PASS: performance >= 85 and accessibility >= 90 on all pages' : '\nT-16 FAIL: see scores above');
process.exit(ok ? 0 : 1);
