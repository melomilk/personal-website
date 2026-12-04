# Milana Pak - personal website (TSIS #01, Software Engineering, KBTU)

A personal website in **Kazakh, Russian and English** that presents my education, completed subjects,
research projects, activities and future plans. Built for TSIS #01 with an AI coding assistant
(Claude, claude.ai) and hosted on InfinityFree.

- Live site: https://milanapak.free.nf
- Repository: https://github.com/melomilk/personal-website
- Pages: Home, Education, Learning, Projects, Activities, Plans, Contact, Privacy, 404

## Tech stack

| Part | Choice | Why |
| --- | --- | --- |
| Pages | Static HTML5, one file per page | Uploads straight to InfinityFree `htdocs`, no build step |
| Styles | One CSS file, no framework, aura background from three small SVG files | Small, easy to explain, full control over the theme |
| Languages | `i18n/kk.json`, `ru.json`, `en.json` + `assets/js/i18n.js` | All text in one place per language (NFR-07) |
| Contact form | Formspree (free plan) | InfinityFree free hosting cannot send email from PHP |
| Fonts | Cormorant Garamond, Raleway (self-hosted, SIL OFL 1.1) | No requests to Google, full Kazakh Cyrillic support |

## Folder structure

```
.
├── index.html, education.html, learning.html, projects.html,
│   activities.html, plans.html, contact.html, privacy.html, 404.html
├── .htaccess              HTTPS redirect, 404 page, UTF-8
├── assets/
│   ├── css/style.css
│   ├── js/i18n.js         language detection, loading and switching
│   ├── js/nav.js          mobile menu and reveal animation
│   ├── js/contact.js      form validation and sending
│   ├── img/               photos (WebP, no location data), favicon, aura background SVGs
│   └── fonts/             Cormorant Garamond and Raleway + their licenses
├── i18n/                  en.json, ru.json, kk.json (same keys in all three)
├── tools/                build-pages.py (page template), i18n-sync.mjs (translations), contrast-check.mjs
├── tests/                automated tests (puppeteer, axe-core) and Lighthouse
└── docs/                  requirements, diagrams (Mermaid), wireframes, test evidence
```

## How language switching works

1. `i18n.js` picks the language: `?lang=` in the URL, then the saved choice (localStorage),
   then the browser language, then English.
2. It loads `i18n/<lang>.json` and replaces the text of every element that has `data-i18n="key"`.
   Attributes (alt text, meta description, aria-label) use `data-i18n-attr="alt:key"`.
3. It sets `<html lang>`, highlights the active language and adds `?lang=` to internal links.
4. The HTML already contains the English text. If a JSON file fails to load, the page stays in
   English and shows a short notice instead of breaking.

## Commands

You need Node.js 18 or newer only for the check tool. The website itself has no dependencies.

```bash
# run locally (fetch() does not work from file://, so use a small server)
python3 -m http.server 8000        # then open http://localhost:8000

# check that all keys exist in all three languages and the English fallback is up to date
node tools/i18n-sync.mjs check

# after editing i18n/en.json, copy the new English text into the HTML pages
node tools/i18n-sync.mjs fill

# check that all text colors meet WCAG AA contrast (4.5:1)
node tools/contrast-check.mjs

# automated tests T-06, T-09, T-11, T-15, T-18 and Lighthouse T-16 (needs the local server above)
npm install --prefix tests
node tests/automated-tests.cjs
node tests/lighthouse.mjs
```

## How to change the menu, header or footer

Edit `tools/build-pages.py`, then run `python3 tools/build-pages.py`, `node tools/i18n-sync.mjs fill` and `check`.
Never edit the header or footer in one HTML file only.

## How to change content

1. Edit the text in `i18n/en.json`, `i18n/ru.json` and `i18n/kk.json` (same key in all three).
2. Run `node tools/i18n-sync.mjs fill` and then `node tools/i18n-sync.mjs check`.
3. A new element needs `data-i18n="new.key"` and plain text only (no tags inside).

## Deployment (InfinityFree)

1. Create a free InfinityFree account and a free subdomain.
2. The contact form sends to Formspree form `mkjbwqjp` (set in the form `action` in `contact.html`).
3. Upload these files and folders into `htdocs` with the File Manager or FTP:
   all `.html` files, `.htaccess`, `assets/`, `i18n/`.
   Do not upload `docs/`, `tools/`, `README.md` or `AGENTS.md`.
4. In the InfinityFree dashboard, issue the free SSL certificate for the subdomain and wait until
   `https://` opens. If the site does not open before the certificate is ready, temporarily remove the
   three `Rewrite` lines from `.htaccess`.
5. Test the public URL in all three languages, on desktop and on a phone.

## Licenses and credits

- Code: MIT License, see `LICENSE`.
- Text and photos: © 2026 Milana Pak, all rights reserved. Not covered by the MIT License.
- Fonts and design reference: see `CREDITS.md`.
