#!/usr/bin/env python3
"""build-pages.py - writes the 9 HTML pages from one template (header, footer and page bodies).

Use it when the menu, header, footer or page structure changes, so all pages stay identical (NFR-02):

    python3 tools/build-pages.py
    node tools/i18n-sync.mjs fill     # puts the English text from i18n/en.json into the pages
    node tools/i18n-sync.mjs check

Text is never written here: every element only gets its data-i18n key. Edit text in i18n/*.json.
"""
import sys, os

OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
GH = "https://github.com/melomilk"
NAV = [("index.html", "nav.home"), ("education.html", "nav.education"), ("learning.html", "nav.learning"),
       ("projects.html", "nav.projects"), ("activities.html", "nav.activities"), ("plans.html", "nav.plans"),
       ("contact.html", "nav.contact")]
CSP = ("default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; "
       "connect-src 'self' https://formspree.io; form-action https://formspree.io; base-uri 'self'; object-src 'none'")


def T(tag, key, cls="", extra=""):
    c = f' class="{cls}"' if cls else ""
    return f'<{tag}{c}{extra} data-i18n="{key}"></{tag}>'


def tags(*items):
    return '<ul class="tags">' + "".join(f"<li>{i}</li>" for i in items) + "</ul>"


def page(name, meta, body, scripts=(), p=""):
    links = []
    for href, key in NAV:
        cur = ' aria-current="page"' if href == name else ""
        links.append(f'          <li><a href="{p}{href}"{cur} data-i18n="{key}"></a></li>')
    extra_js = "".join(f'\n  <script src="{p}assets/js/{s}" defer></script>' for s in scripts)
    return f'''<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="{CSP}">
  <title data-i18n="meta.{meta}.title"></title>
  <meta name="description" content="" data-i18n-attr="content:meta.{meta}.desc">
  <meta name="theme-color" content="#fbfaf2">
  <link rel="icon" href="{p}assets/img/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="{p}assets/css/style.css">
  <script src="{p}assets/js/i18n.js"></script>
  <script src="{p}assets/js/nav.js" defer></script>{extra_js}
</head>
<body>
  <a class="skip-link" href="#main" data-i18n="skip"></a>
  <header class="site-header">
    <div class="container header-inner">
      <a class="logo" href="{p}index.html">Milana Pak</a>
      <nav id="site-nav" class="site-nav" aria-label="" data-i18n-attr="aria-label:nav.label">
        <ul>
{chr(10).join(links)}
        </ul>
      </nav>
      <div class="lang-switch" role="group" aria-label="" data-i18n-attr="aria-label:lang.label">
        <a href="?lang=kk" data-lang="kk" lang="kk" hreflang="kk">ҚАЗ</a>
        <a href="?lang=ru" data-lang="ru" lang="ru" hreflang="ru">РУС</a>
        <a href="?lang=en" data-lang="en" lang="en" hreflang="en">ENG</a>
      </div>
      <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="site-nav">
        <span class="nav-toggle-bars" aria-hidden="true"></span>
        <span class="nav-toggle-label" data-i18n="nav.menu"></span>
      </button>
    </div>
  </header>

  <main id="main">
{body}
  </main>

  <footer class="site-footer">
    <div class="container footer-inner">
      <span data-i18n="footer.copy"></span>
      <a href="{p}privacy.html" data-i18n="footer.privacy"></a>
      <a href="{GH}" target="_blank" rel="noopener noreferrer" data-i18n="footer.github"></a>
    </div>
  </footer>
</body>
</html>
'''


SPARKLES = '''<svg class="sparkles" viewBox="0 0 400 400" aria-hidden="true" focusable="false">
          <path d="M40 60h20M50 50v20" /><circle cx="355" cy="70" r="9" /><path d="M330 330h24M342 318v24" />
          <circle cx="30" cy="338" r="18" class="sun" />
          <path d="M36 150l7 17 17 7-17 7-7 17-7-17-17-7 17-7z" class="fill" />
          <path d="M372 190l6 14 14 6-14 6-6 14-6-14-14-6 14-6z" class="fill" />
        </svg>'''

def badge_item(badge, title, org, text, badge_is_key=False, h="h3"):
    b = T("span", badge, "timeline-badge") if badge_is_key else f'<span class="timeline-badge">{badge}</span>'
    return f'''        <li class="timeline-item reveal">
          {b}
          <div class="card">
            {T(h, title, "card-title" if h == "h2" else "")}
            {T("p", org, "card-org")}
            {T("p", text)}
          </div>
        </li>'''

def card(title, text, tag_html="", h="h3"):
    return f'''        <article class="card reveal">
          {T(h, title, "card-title" if h == "h2" else "")}
          {T("p", text)}
          {tag_html}
        </article>'''

pages = {}

pages["index.html"] = ("home", f'''    <section class="hero container">
      <div class="hero-text reveal">
        {T("h1", "home.hello")}
        {T("p", "home.p1", "lead")}
        {T("p", "home.p2")}
        {T("p", "home.p3")}
        <div class="hero-actions">
          <a class="btn btn-primary" href="projects.html" data-i18n="home.cta.projects"></a>
          <a class="btn btn-ghost" href="contact.html" data-i18n="home.cta.contact"></a>
        </div>
      </div>
      <div class="hero-media reveal">
        {SPARKLES}
        <img class="portrait" src="assets/img/milana-portrait.webp" width="720" height="900" alt="" data-i18n-attr="alt:home.photo.alt" fetchpriority="high">
      </div>
    </section>

    <section class="section container" aria-labelledby="areas-title">
      <h2 id="areas-title" data-i18n="home.areas.title"></h2>
      <div class="card-grid">
{card("home.area1.title", "home.area1.text", tags("Python", "BERTopic", "LDA"))}
{card("home.area2.title", "home.area2.text", tags("LLM", "Python"))}
{card("home.area3.title", "home.area3.text", tags("Sentinel-2", "Google Earth Engine", "XGBoost", "SHAP"))}
      </div>
    </section>

    <section class="section container" aria-labelledby="highlights-title">
      <h2 id="highlights-title" data-i18n="home.highlights.title"></h2>
      <ol class="timeline">
{badge_item("2026", "home.h1.title", "home.h1.org", "home.h1.text")}
{badge_item("2026", "home.h2.title", "home.h2.org", "home.h2.text")}
{badge_item("2026", "home.h3.title", "home.h3.org", "home.h3.text")}
      </ol>
    </section>''')

pages["education.html"] = ("edu", f'''    <section class="section container page-head">
      {T("h1", "edu.title")}
      {T("p", "edu.intro", "lead")}
    </section>
    <section class="section container">
      <ol class="timeline">
{badge_item("edu.kbtu.badge", "edu.kbtu.title", "edu.kbtu.meta", "edu.kbtu.text", True, "h2")}
{badge_item("edu.school.badge", "edu.school.title", "edu.school.meta", "edu.school.text", True, "h2")}
      </ol>
      <p><a class="text-link" href="learning.html" data-i18n="edu.next"></a></p>
    </section>''')

subjects = ["calc1", "calc2", "stats", "db", "ai", "oop", "web"]
pages["learning.html"] = ("learn", f'''    <section class="section container page-head">
      {T("h1", "learn.title")}
      {T("p", "learn.intro", "lead")}
    </section>
    <section class="section container">
      <div class="card-grid">
{chr(10).join(card(f"learn.{s}.title", f"learn.{s}.text", h="h2") for s in subjects)}
      </div>
    </section>
    <section class="section container" aria-labelledby="skills-title">
      <h2 id="skills-title" data-i18n="learn.skills.title"></h2>
      <div class="card-grid">
        <article class="card reveal">{T("h3", "learn.skills.ml")}{tags("Python", "scikit-learn", "XGBoost", "SHAP", "YOLO")}</article>
        <article class="card reveal">{T("h3", "learn.skills.dev")}{tags("Java", "HTML", "CSS", "JavaScript", "FastAPI", "Docker")}</article>
        <article class="card reveal">{T("h3", "learn.skills.data")}{tags("SQL", "Google Earth Engine", "BERTopic", "Git", "LaTeX")}</article>
      </div>
    </section>''')

pages["projects.html"] = ("proj", f'''    <section class="section container page-head">
      {T("h1", "proj.title")}
      {T("p", "proj.intro", "lead")}
    </section>
    <section class="section container">
      <article class="project reveal" aria-labelledby="aist-title">
        <img class="project-img" src="assets/img/aist-talk.webp" width="760" height="840" alt="" data-i18n-attr="alt:proj.aist.photo.alt" loading="lazy">
        <div class="project-body">
          <h2 id="aist-title" data-i18n="proj.aist.title"></h2>
          {T("p", "proj.aist.venue", "card-org")}
          <p class="paper"><span data-i18n="proj.paper"></span> <cite lang="en">Land Cover Classification in Kazakh Steppes Using Sentinel-2 Spectral Indices and Settlement Proximity: A Machine Learning Approach</cite></p>
          {T("p", "proj.aist.p1")}
          {T("p", "proj.aist.p2")}
          {T("p", "proj.aist.p3")}
          {T("p", "proj.aist.role", "role")}
          {tags("Python", "Sentinel-2", "Google Earth Engine", "Random Forest", "XGBoost", "SVM", "SHAP")}
          <a class="btn btn-ghost" href="{GH}/kazakh-steppes" target="_blank" rel="noopener noreferrer" data-i18n="proj.aist.link"></a>
        </div>
      </article>
      <article class="project project-alt reveal" aria-labelledby="digra-title">
        <img class="project-img" src="assets/img/digra-badge.webp" width="1000" height="750" alt="" data-i18n-attr="alt:proj.digra.photo.alt" loading="lazy">
        <div class="project-body">
          <h2 id="digra-title" data-i18n="proj.digra.title"></h2>
          {T("p", "proj.digra.venue", "card-org")}
          <p class="paper"><span data-i18n="proj.paper"></span> <cite lang="en">How Gamification Rewards Shape Motivation: A Self-Determination Theory Perspective</cite></p>
          {T("p", "proj.digra.p1")}
          {T("p", "proj.digra.p2")}
          {T("p", "proj.digra.p3")}
          {T("p", "proj.digra.role", "role")}
        </div>
      </article>
      <p><a class="text-link" href="{GH}" target="_blank" rel="noopener noreferrer" data-i18n="proj.more"></a></p>
    </section>''')

def ec(n):
    return f'''        <article class="card reveal">
          {T("h3", f"act.ec{n}.title")}
          {T("p", f"act.ec{n}.text")}
        </article>'''

pages["activities.html"] = ("act", f'''    <section class="section container page-head split">
      <div>
        {T("h1", "act.title")}
        {T("p", "act.intro", "lead")}
      </div>
      <img class="side-photo reveal" src="assets/img/digra-badge-selfie.webp" width="900" height="771" alt="" data-i18n-attr="alt:act.photo.alt" loading="lazy">
    </section>
    <section class="section container" aria-labelledby="ach-title">
      <h2 id="ach-title" data-i18n="act.ach.title"></h2>
      <ul class="check-list">
        <li class="reveal" data-i18n="act.ach1"></li>
        <li class="reveal" data-i18n="act.ach2"></li>
        <li class="reveal" data-i18n="act.ach3"></li>
      </ul>
    </section>
    <section class="section container" aria-labelledby="exp-title">
      <h2 id="exp-title" data-i18n="act.exp.title"></h2>
      <ol class="timeline">
{badge_item("2026", "act.exp1.title", "act.exp1.org", "act.exp1.text")}
      </ol>
    </section>
    <section class="section container" aria-labelledby="ec-title">
      <h2 id="ec-title" data-i18n="act.ec.title"></h2>
      <div class="card-grid two">
{ec(1)}
{ec(2)}
{ec(3)}
{ec(4)}
      </div>
    </section>
    <section class="section container" aria-labelledby="hob-title">
      <h2 id="hob-title" data-i18n="act.hob.title"></h2>
      <ul class="pill-row">
        <li data-i18n="act.hob1"></li>
        <li data-i18n="act.hob2"></li>
        <li data-i18n="act.hob3"></li>
      </ul>
    </section>''')

pages["plans.html"] = ("plans", f'''    <section class="section container page-head narrow">
      {T("h1", "plans.title")}
      {T("p", "plans.p1", "lead")}
      {T("p", "plans.p2")}
      {T("p", "plans.p3")}
    </section>
    <section class="section container" aria-labelledby="where-title">
      <h2 id="where-title" data-i18n="plans.where.title"></h2>
      {T("p", "plans.where.text")}
      <ul class="region-grid">
        <li class="card reveal" data-i18n="plans.cn"></li>
        <li class="card reveal" data-i18n="plans.jp"></li>
        <li class="card reveal" data-i18n="plans.sg"></li>
        <li class="card reveal" data-i18n="plans.tw"></li>
      </ul>
    </section>''')

def field(fid, key, control):
    return f'''          <div class="field">
            <label for="{fid}" data-i18n="{key}"></label>
            {control}
            <p id="{fid}-err" class="field-error" hidden></p>
          </div>'''

pages["contact.html"] = ("contact", f'''    <section class="section container page-head narrow">
      {T("h1", "contact.title")}
      {T("p", "contact.intro", "lead")}
    </section>
    <section class="section container contact-layout">
      <form id="contact-form" class="contact-form card" action="https://formspree.io/f/mkjbwqjp" method="POST" novalidate>
        {T("p", "contact.required", "form-note")}
{field("cf-name", "contact.name", '<input id="cf-name" name="name" type="text" autocomplete="name" maxlength="100" required aria-describedby="cf-name-err">')}
{field("cf-email", "contact.email", '<input id="cf-email" name="email" type="email" autocomplete="email" maxlength="254" required aria-describedby="cf-email-err">')}
{field("cf-message", "contact.message", '<textarea id="cf-message" name="message" rows="6" maxlength="2000" required aria-describedby="cf-message-err"></textarea>')}
          <div class="hp" aria-hidden="true">
            <label for="cf-gotcha">Leave this field empty</label>
            <input id="cf-gotcha" name="_gotcha" type="text" tabindex="-1" autocomplete="off">
          </div>
          <button class="btn btn-primary" type="submit" data-i18n="contact.send"></button>
          <p class="form-status" role="status" aria-live="polite"></p>
          <div hidden>
            <span data-i18n="contact.err.name"></span>
            <span data-i18n="contact.err.email"></span>
            <span data-i18n="contact.err.message"></span>
            <span data-i18n="contact.sending"></span>
            <span data-i18n="contact.ok"></span>
            <span data-i18n="contact.fail"></span>
          </div>
      </form>
      <aside class="card contact-side">
        {T("h2", "contact.other")}
        <ul class="link-list">
          <li><a href="{GH}" target="_blank" rel="noopener noreferrer" data-i18n="contact.github"></a></li>
          <li><a href="privacy.html" data-i18n="contact.privacy"></a></li>
        </ul>
      </aside>
    </section>''')

def psec(n):
    return f'''      <section class="privacy-block">
        {T("h2", f"privacy.{n}.title")}
        {T("p", f"privacy.{n}.text")}
      </section>'''

pages["privacy.html"] = ("privacy", f'''    <article class="section container narrow">
      {T("h1", "privacy.title")}
      {T("p", "privacy.updated", "card-org")}
{chr(10).join(psec(n) for n in ["pub", "not", "form", "track", "photos", "q"])}
    </article>''')

pages["404.html"] = ("404", f'''    <section class="section container narrow not-found">
      <p class="nf-code" aria-hidden="true">404</p>
      {T("h1", "nf.title")}
      {T("p", "nf.text", "lead")}
      <a class="btn btn-primary" href="/index.html" data-i18n="nf.home"></a>
    </section>''')

for name, (meta, body) in pages.items():
    scripts = ("contact.js",) if name == "contact.html" else ()
    prefix = "/" if name == "404.html" else ""
    html = page(name, meta, body, scripts, prefix)
    with open(os.path.join(OUT, name), "w", encoding="utf-8") as f:
        f.write(html)
print("wrote", len(pages), "pages")
