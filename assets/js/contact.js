/*
 * contact.js - checks the contact form before sending and sends it to Formspree (FR-10, AC-09, AC-10).
 * All messages come from the translation files through window.I18N.t().
 */
(function () {
  'use strict';

  var form = document.getElementById('contact-form');
  if (!form) return;

  var statusEl = form.querySelector('.form-status');
  var button = form.querySelector('button[type="submit"]');
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  var RULES = [
    { id: 'cf-name', min: 2, max: 100, msg: 'contact.err.name' },
    { id: 'cf-email', email: true, msg: 'contact.err.email' },
    { id: 'cf-message', min: 10, max: 2000, msg: 'contact.err.message' }
  ];

  function t(key) {
    return window.I18N ? window.I18N.t(key) : key;
  }

  // Shows or clears the message for one field. Returns true when the field is valid.
  function check(rule) {
    var input = document.getElementById(rule.id);
    var error = document.getElementById(rule.id + '-err');
    var value = input.value.trim();
    var ok = rule.email
      ? value.length <= 254 && EMAIL_RE.test(value)
      : value.length >= rule.min && value.length <= rule.max;

    if (ok) {
      input.removeAttribute('aria-invalid');
      error.hidden = true;
      error.textContent = '';
      delete error.dataset.msg;
    } else {
      input.setAttribute('aria-invalid', 'true');
      error.dataset.msg = rule.msg;
      error.textContent = t(rule.msg);
      error.hidden = false;
    }
    return ok;
  }

  function setStatus(key, kind) {
    statusEl.className = 'form-status' + (kind ? ' is-' + kind : '');
    if (key) {
      statusEl.dataset.msg = key;
      statusEl.textContent = t(key);
    } else {
      delete statusEl.dataset.msg;
      statusEl.textContent = '';
    }
  }

  var sending = false;

  // When the language changes, re-translate any message that is currently visible.
  // i18n.js has just reset the button to "Send"; while a message is still sending it must say "Sending..." (review R-03).
  document.addEventListener('i18n:change', function () {
    form.querySelectorAll('[data-msg]').forEach(function (el) {
      el.textContent = t(el.dataset.msg);
    });
    if (sending) button.textContent = t('contact.sending');
  });

  RULES.forEach(function (rule) {
    document.getElementById(rule.id).addEventListener('blur', function (e) {
      if (e.target.value) check(rule);
    });
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    setStatus(null);

    var firstInvalid = null;
    RULES.forEach(function (rule) {
      if (!check(rule) && !firstInvalid) firstInvalid = rule;
    });
    if (firstInvalid) {
      document.getElementById(firstInvalid.id).focus();
      return;
    }

    // Honeypot: real people never fill this hidden field, bots often do.
    if (form.elements._gotcha.value) {
      form.reset();
      setStatus('contact.ok', 'ok');
      return;
    }

    if (form.action.indexOf('REPLACE_WITH') !== -1) {
      console.warn('[contact] Formspree form ID is not set in contact.html');
      setStatus('contact.fail', 'error');
      return;
    }

    sending = true;
    button.disabled = true;
    button.textContent = t('contact.sending');

    fetch(form.action, {
      method: 'POST',
      body: new FormData(form),
      headers: { Accept: 'application/json' }
    })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        form.reset();
        setStatus('contact.ok', 'ok');
      })
      .catch(function (err) {
        console.warn('[contact] sending failed:', err);
        setStatus('contact.fail', 'error');
      })
      .then(function () {
        sending = false;
        button.disabled = false;
        button.textContent = t('contact.send');
      });
  });
})();
