# Agent code review (T7, exchange E10)

- Date: December 4, 2026
- Reviewer: Claude (claude.ai), model Claude Opus 5.5, acting as a code-review agent
- Scope: all files in the repository at commit `f523895` (9 pages, `style.css`, 3 JS modules, 3 translation files,
  `.htaccess`, tools, tests, README, AGENTS.md, docs)
- Checked against: FR-01 to FR-12, NFR-01 to NFR-10, AC-01 to AC-15 (`docs/requirements.md`), security,
  accessibility (WCAG 2.1 AA), maintainability
- Method: reading every file, automated searches (placeholders, broken references, unused CSS), and
  browser checks in headless Chrome for each suspected problem. Every finding below was reproduced, not guessed.

## What is already good
- No `innerHTML`: all text goes in with `textContent`, so translation files cannot inject HTML.
- Content-Security-Policy in every page allows only the site's own scripts, styles, fonts and images, plus Formspree.
- External links use `target="_blank"` with `rel="noopener noreferrer"`.
- Form input is validated with length limits and `maxlength`; a honeypot field filters simple bots.
- No secrets in the repository. The Formspree form ID is public by design.
- Semantic landmarks, skip link, visible focus, labelled form fields, translated alt text; axe-core: 0 violations.
- All visible text lives in the three JSON files, and `tools/i18n-sync.mjs check` keeps them consistent.

## Findings

| ID | Severity | Area | Finding and evidence | Suggested fix |
| --- | --- | --- | --- | --- |
| R-01 | Medium | Maintainability | The header and footer are copied into all 9 pages, and the script that generated them is not in the repository. Changing one menu item means editing 9 files by hand, and a missed file breaks NFR-02 (same navigation everywhere). | Add the page generator to `tools/` and document it in README and AGENTS.md. |
| R-02 | Medium | Accessibility / robustness | Printing a page or saving it as PDF hides content that has not been scrolled into view yet. Reproduced: on Home, 3 of 8 content blocks have `opacity: 0` in print mode. | Add `@media print` rules that always show `.reveal` blocks. |
| R-03 | Low | Internationalisation (FR-03) | If the language is switched while a message is sending, the disabled button changes from "Sending..." to "Отправить" (Send) although sending is still in progress. Reproduced in headless Chrome. | Keep the button text tied to the sending state when the language changes. |
| R-04 | Low | Documentation | `README.md` still shows the placeholder `https://<your-subdomain>/` instead of the live URL. `docs/requirements.md` links to `docs/traceability.md`, which does not exist. | Put `https://milanapak.free.nf` in README; add `docs/traceability.md` or change the link. |
| R-05 | Low | Security | No clickjacking protection: a `<meta>` CSP cannot set `frame-ancestors`, and `.htaccess` sends no `X-Frame-Options` or `X-Content-Type-Options` headers. Another site could load this site in a hidden frame. | Add the headers in `.htaccess`. Risk: if the free host lacks `mod_headers`, a plain `Header` line returns error 500 for the whole site. |
| R-06 | Low | Performance | `i18n.js` loads translations with `cache: 'no-cache'`, so every page view asks the server for the JSON file again while the page is briefly hidden. On slow free hosting this adds waiting time. | Use normal browser caching. Trade-off: after a translation update, a returning visitor may see the old text until the cache expires. |
| R-07 | Info | Requirements coverage | Manual checks are still open: T-03 (Kazakh letters live), T-04, T-05, T-08 (Escape key), T-12, T-13 (404 live), T-14 (keyboard only), T-17 (HTTPS redirect), T-19 (browsers), T-22 (user test). | Run them on https://milanapak.free.nf before submission. |

## Decisions

Decided by Milana Pak. See the T7 section of the report for reasons.

| ID | Decision | Reason and evidence |
| --- | --- | --- |
| R-01 | Accepted | A missed page would break NFR-02. `tools/build-pages.py` now regenerates all 9 pages; running it reproduced the existing HTML byte for byte (no diff). |
| R-02 | Accepted | Reviewers may print or save the site as PDF. Retest: 0 hidden blocks in print mode on 8 pages x 3 languages; printed PDF of Home (kk) checked visually. |
| R-03 | Accepted | Small, but it breaks FR-03 (all messages in the current language). Retest: button reads "Отправка..." and "Жіберілуде..." while sending after switching language. |
| R-04 | Accepted | Placeholder text and broken links count against T4 cleanup. README now shows the live URL; the missing traceability link now points to the report. |
| R-05 | Corrected | Accepted the goal, changed the fix: headers are wrapped in `<IfModule mod_headers.c>` so the free host cannot fail with error 500 just because the module is missing, and I check the live site after uploading. If it still returns 500, the block is removed and the risk accepted. |
| R-06 | Rejected | Lighthouse already scores 100 (Performance) on all three tested pages, and I am still correcting translations this week. With caching, returning visitors could see outdated Kazakh or Russian text, which is worse than a few milliseconds. |
| R-07 | Accepted (no code change) | These are manual checks on the live site; they are my remaining to-do before submission. |
