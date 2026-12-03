/*
 * i18n.js - language switching for Kazakh (kk), Russian (ru) and English (en).
 *
 * How it works (see docs/diagrams/sequence-language-switch.mmd):
 *  1. Pick a language: ?lang= in the URL, then the saved choice, then the browser language, then English.
 *  2. Load i18n/<lang>.json and put each string into the element with the matching data-i18n key.
 *     Attributes are translated with data-i18n-attr="attr:key;attr2:key2".
 *  3. Set <html lang>, mark the active switcher link, keep ?lang= on internal links, save the choice.
 *
 * The HTML already contains the English text. That text is read once and used as the fallback,
 * so if a translation file fails to load the page still works in English (NFR-10).
 */
(function () {
  'use strict';

  var SUPPORTED = ['kk', 'ru', 'en'];
  var FALLBACK = 'en';
  var STORAGE_KEY = 'lang';
  var root = document.documentElement;
  var baseUrl = new URL('../../i18n/', document.currentScript.src);
  var fallbackDict = {};
  var dict = {};
  var current = FALLBACK;

  root.classList.add('js');

  function isSupported(lang) {
    return SUPPORTED.indexOf(lang) !== -1;
  }

  function has(obj, key) {
    return Object.prototype.hasOwnProperty.call(obj, key);
  }

  // localStorage can throw (private mode, blocked storage), so every access is guarded.
  function getSaved() {
    try { return window.localStorage.getItem(STORAGE_KEY); } catch (e) { return null; }
  }

  function save(lang) {
    try { window.localStorage.setItem(STORAGE_KEY, lang); } catch (e) { /* ignore */ }
  }

  function chooseLanguage() {
    var fromUrl = new URLSearchParams(window.location.search).get('lang');
    if (isSupported(fromUrl)) return fromUrl;
    var saved = getSaved();
    if (isSupported(saved)) return saved;
    var browser = (navigator.language || '').slice(0, 2).toLowerCase();
    return isSupported(browser) ? browser : FALLBACK;
  }

  function eachAttr(el, fn) {
    el.getAttribute('data-i18n-attr').split(';').forEach(function (pair) {
      var i = pair.indexOf(':');
      if (i > 0) fn(pair.slice(0, i).trim(), pair.slice(i + 1).trim());
    });
  }

  // Reads the English text that is already in the page.
  function readFallback() {
    var d = {};
    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      d[el.getAttribute('data-i18n')] = el.textContent;
    });
    document.querySelectorAll('[data-i18n-attr]').forEach(function (el) {
      eachAttr(el, function (attr, key) { d[key] = el.getAttribute(attr) || ''; });
    });
    return d;
  }

  function t(key) {
    if (has(dict, key)) return dict[key];
    if (has(fallbackDict, key)) return fallbackDict[key];
    return key;
  }

  // Adds ?lang=xx to links that point to pages of this site, so the language survives navigation.
  function updateLinks() {
    document.querySelectorAll('a[href]:not([data-lang])').forEach(function (a) {
      var original = a.getAttribute('data-href') || a.getAttribute('href');
      if (!/^\/?[^:?#]*\.html(#.*)?$/.test(original)) return; // skip external, mailto and anchor links
      a.setAttribute('data-href', original);
      var parts = original.split('#');
      a.setAttribute('href', parts[0] + '?lang=' + current + (parts[1] ? '#' + parts[1] : ''));
    });
  }

  function updateSwitcher() {
    document.querySelectorAll('a[data-lang]').forEach(function (a) {
      if (a.getAttribute('data-lang') === current) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
  }

  function updateUrl() {
    var url = new URL(window.location.href);
    url.searchParams.set('lang', current);
    window.history.replaceState(null, '', url.pathname + url.search + url.hash);
  }

  function apply() {
    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      el.textContent = t(el.getAttribute('data-i18n'));
    });
    document.querySelectorAll('[data-i18n-attr]').forEach(function (el) {
      eachAttr(el, function (attr, key) { el.setAttribute(attr, t(key)); });
    });
    root.setAttribute('lang', current);
    updateSwitcher();
    updateLinks();
    updateUrl();
    document.dispatchEvent(new CustomEvent('i18n:change', { detail: { lang: current } }));
  }

  function showNotice(show) {
    var notice = document.getElementById('i18n-notice');
    if (!show) {
      if (notice) notice.remove();
      return;
    }
    if (notice) return;
    notice = document.createElement('p');
    notice.id = 'i18n-notice';
    notice.className = 'i18n-notice';
    notice.setAttribute('role', 'status');
    // Shown in English on purpose: the translation is exactly what failed to load.
    notice.textContent = 'The translation could not be loaded, so this page is shown in English.';
    var main = document.getElementById('main');
    if (main) main.insertBefore(notice, main.firstChild);
  }

  function load(lang) {
    if (lang === FALLBACK) return Promise.resolve({}); // English is already in the page
    return fetch(new URL(lang + '.json', baseUrl).href, { cache: 'no-cache' }).then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    });
  }

  function setLanguage(lang) {
    if (!isSupported(lang)) lang = FALLBACK;
    return load(lang)
      .then(function (data) {
        dict = data;
        current = lang;
        save(lang);
        showNotice(false);
        apply();
      })
      .catch(function (err) {
        console.warn('[i18n] could not load "' + lang + '":', err);
        dict = {};
        current = FALLBACK;
        apply();
        showNotice(true);
      })
      .then(function () {
        root.classList.remove('i18n-pending');
      });
  }

  var initial = chooseLanguage();
  // Hide the page for a moment so English does not flash before Kazakh or Russian appears.
  if (initial !== FALLBACK) {
    root.classList.add('i18n-pending');
    window.setTimeout(function () { root.classList.remove('i18n-pending'); }, 2500);
  }

  document.addEventListener('DOMContentLoaded', function () {
    fallbackDict = readFallback();
    setLanguage(initial);
  });

  // Switcher links work without JavaScript too (?lang=xx); with JavaScript there is no reload.
  document.addEventListener('click', function (e) {
    var link = e.target.closest ? e.target.closest('a[data-lang]') : null;
    if (!link) return;
    e.preventDefault();
    setLanguage(link.getAttribute('data-lang'));
  });

  window.I18N = {
    t: t,
    getLanguage: function () { return current; },
    setLanguage: setLanguage
  };
})();
