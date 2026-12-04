# Requirements baseline (T1)

Full version with backlog and checkpoint log: see 01_Report.pdf. IDs are stable; the traceability table
(acceptance criterion -> test -> result) is in 01_Report.pdf, section T6. Raw automated results: `docs/evidence/`.

## Functional requirements
| ID | Requirement |
| --- | --- |
| FR-01 | Home page shows name, a short introduction and links to every main section. |
| FR-02 | Every page shows a language switcher: ҚАЗ, РУС, ENG. |
| FR-03 | Switching language keeps the visitor on the same page and changes all text, navigation, buttons, form messages, page title and meta description. |
| FR-04 | The chosen language is kept across pages and visits and shown in the URL as `?lang=kk/ru/en`. |
| FR-05 | Education page shows KBTU, major, year of study and previous high school. |
| FR-06 | Learning page lists completed subjects with a one-sentence description each. No grades. |
| FR-07 | Projects page shows each project with title, description, role, tools and a link only if safe. |
| FR-08 | Activities page shows hobbies, achievements and extracurricular activities under separate headings. |
| FR-09 | Plans page describes future study and career plans. |
| FR-10 | Contact page has a form (name, email, message) with validation and translated error and success messages. |
| FR-11 | Footer of every page links to a Privacy page. |
| FR-12 | Unknown URLs show a translated 404 page with a link to Home. |

## Non-functional requirements
| ID | Category | Requirement |
| --- | --- | --- |
| NFR-01 | Responsiveness | Usable from 320 to 1920 px, no horizontal scrolling. |
| NFR-02 | Usability | Every main page reachable in one click; navigation in the same place on every page. |
| NFR-03 | Accessibility | Alt text, contrast at least 4.5:1, keyboard navigation with visible focus, one h1 per page, Lighthouse Accessibility at least 90. |
| NFR-04 | Privacy | No phone, address, grades, GPA, student ID or documents; no analytics or tracking cookies. |
| NFR-05 | Security | HTTPS only; form input validated; no secrets in the repository; CSP blocks inline and third-party scripts. |
| NFR-06 | Performance | Lighthouse Performance at least 85 on mobile; images under 200 KB. |
| NFR-07 | Maintainability | All text in the JSON files; a new language = one JSON file and one switcher link. |
| NFR-08 | Compatibility | Latest Chrome, Firefox, Edge, Safari; Android and iOS. |
| NFR-09 | Internationalisation | UTF-8, correct `lang` attribute, Kazakh letters render on the deployed site. |
| NFR-10 | Dependability | If JavaScript or a translation file fails, the page still shows English. Source backed up in Git. |

## User stories and acceptance criteria
- **US-01** Visitor who reads Kazakh or Russian switches the language.
  - AC-01 Switching changes all text, navigation, title and `<html lang>`; visitor stays on the same page.
  - AC-02 The choice is kept on other pages and on the next visit.
  - AC-03 Kazakh letters ә ғ қ ң ө ұ ү һ і display correctly on the deployed URL.
- **US-02** Admissions reviewer finds education and plans quickly.
  - AC-04 From Home, one click on "Education" shows KBTU, major, year and high school.
- **US-03** Research supervisor sees projects with evidence.
  - AC-05 Each project shows title, description, role and tools.
  - AC-06 Project links open in a new tab without errors.
- **US-04** Mobile visitor reads the site on a phone.
  - AC-07 At 375 px no horizontal scrolling, text readable without zoom.
  - AC-08 Below 960 px the menu button opens and closes the navigation.
- **US-05** Visitor contacts Milana without seeing her phone or address.
  - AC-09 Empty field or invalid email shows a translated error next to the field; nothing is sent.
  - AC-10 Valid input shows a translated success message; a failure shows a clear error.
- **US-06** Privacy-conscious visitor reads what is collected.
  - AC-11 Footer "Privacy" link opens the statement in the current language.
- **US-07** Classmate sees activities.
  - AC-12 Hobbies, achievements and extracurricular activities appear under separate headings.
- **US-08** Visitor with a broken link is not lost.
  - AC-13 Unknown URL shows the 404 page with a link to Home.
- **US-09** Keyboard or screen reader user.
  - AC-14 Tab reaches all links, the switcher and all form fields in order with visible focus.
  - AC-15 Images have meaningful alt text in the current language.

Note: the menu breakpoint is 960 px (changed from 768 px during implementation because seven
menu items plus the language switcher did not fit in Kazakh and Russian).
