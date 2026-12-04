# AGENTS.md - instructions for AI coding assistants working on this repository

## Scope
Static personal website of Milana Pak in Kazakh (kk), Russian (ru) and English (en).
Hosted on InfinityFree (Apache, free plan): **no server-side code, no database, no build step.**
Out of scope: login or private areas, blog, analytics, any paid service.

## Repository map
- `*.html` - one file per page. Header and footer are repeated in each page; change all pages together.
- `assets/css/style.css` - all styles. Colors are CSS variables in `:root`.
- `assets/js/i18n.js` - language logic. `assets/js/nav.js` - menu and animation. `assets/js/contact.js` - form.
- `i18n/*.json` - all visible text. The three files must always have identical keys.
- `tools/i18n-sync.mjs` - `check` and `fill` commands.
- `docs/` - requirements, diagrams, wireframes, test evidence. Not uploaded to the server.

## Commands
```bash
python3 -m http.server 8000          # run locally
node tools/i18n-sync.mjs check       # must pass before every commit
node tools/i18n-sync.mjs fill        # after changing i18n/en.json
node tools/contrast-check.mjs        # after changing any color in style.css
```

## Conventions
- Semantic HTML: one `<h1>` per page, `<main id="main">`, landmarks, real `<button>` and `<a>`.
- Never put text directly in HTML without a `data-i18n` key, except proper nouns (tool names, paper titles marked `lang="en"`).
- A `data-i18n` element contains plain text only. Translated attributes use `data-i18n-attr="attr:key"`.
- Every `<img>` has `width`, `height` and a translated `alt`. Images are WebP under 200 KB with no location data.
- No inline scripts or inline styles: the Content-Security-Policy in each page blocks them.
- No external requests except `https://formspree.io` for the contact form.
- Use `textContent`, never `innerHTML`, when inserting text.
- Plain JavaScript (no frameworks), plain CSS, 2-space indentation.
- Do not publish: phone number, home address, student ID, grades, GPA, documents, other people's photos.

## Acceptance criteria to keep passing
Full list with IDs is in `docs/requirements.md`. The most important:
- AC-01/AC-02: switching language changes all text, the title and `<html lang>`, stays on the same page, and is remembered.
- AC-03: Kazakh letters (ә ғ қ ң ө ұ ү һ і) display correctly.
- AC-07/AC-08: no horizontal scrolling at 320 px; the menu button opens and closes the menu.
- AC-09/AC-10: the form shows translated errors and a translated success or failure message.
- AC-13: unknown URLs show the 404 page.
- AC-14/AC-15: everything works with the keyboard; images have meaningful alt text.

## Definition of done for any change
1. `node tools/i18n-sync.mjs check` passes.
2. The change works in kk, ru and en, at 320 px and 1280 px wide.
3. No errors in the browser console.
4. The commit message says what changed and which requirement it relates to.
