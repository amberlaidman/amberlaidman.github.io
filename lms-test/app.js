/* Puts the pieces together. © 2026 Amber Laidman. All rights reserved. */
(function () {
  'use strict';
  const COURSES = [{ id: 'mindfulness-work', title: 'Mindfulness and Stress Management in the Workplace', folder: 'course/' }];
  const course = COURSES[0], store = window.LmsStore;
  const $ = id => document.getElementById(id), frame = $('course-frame'), note = $('note'), root = document.documentElement;
  function say(text) { note.textContent = text || ''; note.hidden = !text; }
  const warn = { save: 'This browser is not letting the page save results, which can happen in Private Browsing. The course still works, but results are not being kept.' };
  if (!store.available()) say(warn.save);

  /* Display choices: kept in this browser, apart from results */
  const KEY = 'amberlms:pref', ZOOM = { normal: 1, large: 1.18, xlarge: 1.36 };
  let pref = { size: 'normal', spacing: 'normal', font: 'course', contrast: false, motion: false };
  try { Object.assign(pref, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* storage is off */ }
  function applyToCourse() {
    try {
      const d = frame.contentDocument; if (!d || !d.documentElement) return;
      d.documentElement.style.zoom = pref.size === 'normal' ? '' : String(ZOOM[pref.size]);
      let t = d.getElementById('lms-look'); if (t) t.remove();
      const css = [];
      if (pref.spacing !== 'normal') css.push('p,li,dd,dt,label,blockquote,td,legend,figcaption,textarea,.lead,.pull{line-height:' + (pref.spacing === 'roomy' ? '1.8' : '2.1') + '!important}' + (pref.spacing === 'roomiest' ? 'p,li,dd,dt,label,blockquote,td,legend,figcaption,textarea{letter-spacing:.04em!important;word-spacing:.1em!important}' : ''));
      if (pref.font === 'plain') css.push('body,button,input,textarea,select,h1,h2,h3,h4,blockquote,.lead,.pull,.label{font-family:Arial,Helvetica,sans-serif!important}');
      if (pref.font === 'hyper') {
        const u = n => new URL('fonts/AtkinsonHyperlegible-' + n + '.ttf', document.baseURI).href;
        css.push('@font-face{font-family:"Atkinson Hyperlegible";src:url(' + u('Regular') + ');font-weight:400;font-style:normal}@font-face{font-family:"Atkinson Hyperlegible";src:url(' + u('Bold') + ');font-weight:700;font-style:normal}@font-face{font-family:"Atkinson Hyperlegible";src:url(' + u('Italic') + ');font-weight:400;font-style:italic}@font-face{font-family:"Atkinson Hyperlegible";src:url(' + u('BoldItalic') + ');font-weight:700;font-style:italic}body,button,input,textarea,select,h1,h2,h3,h4,blockquote,.lead,.pull,.label{font-family:"Atkinson Hyperlegible",Arial,Helvetica,sans-serif!important}');
      }
      if (css.length) { t = d.createElement('style'); t.id = 'lms-look'; t.textContent = css.join(''); d.head.appendChild(t); }
      let s = d.getElementById('lms-motion');
      if (pref.motion && !s) { s = d.createElement('style'); s.id = 'lms-motion'; s.textContent = '*,*::before,*::after{transition:none!important;animation:none!important;scroll-behavior:auto!important}canvas.bloom{display:none!important}.cover.hide h1{opacity:1!important}'; d.head.appendChild(s); }
      if (!pref.motion && s) s.remove();
    } catch (e) { /* course not ready yet */ }
  }
  function applyPref(save) {
    if (pref.size === 'normal') root.removeAttribute('data-size'); else root.dataset.size = pref.size;
    if (pref.spacing === 'normal') root.removeAttribute('data-spacing'); else root.dataset.spacing = pref.spacing;
    if (pref.font === 'course') root.removeAttribute('data-font'); else root.dataset.font = pref.font;
    document.querySelectorAll('button[data-spacing]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.spacing === pref.spacing)));
    document.querySelectorAll('button[data-font]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.font === pref.font)));
    if (pref.contrast) root.dataset.contrast = 'high'; else root.removeAttribute('data-contrast');
    if (pref.motion) root.dataset.motion = 'stop'; else root.removeAttribute('data-motion');
    document.querySelectorAll('button[data-size]').forEach(b => { b.setAttribute('aria-pressed', String(b.dataset.size === pref.size)); });
    $('pref-contrast').checked = pref.contrast; $('pref-motion').checked = pref.motion;
    applyToCourse();
    if (save) try { localStorage.setItem(KEY, JSON.stringify(pref)); } catch (e) { /* storage is off */ }
  }
  const dbtn = $('disp-btn'), dpan = $('disp-panel');
  function dispOpen(open) { dpan.hidden = !open; dbtn.setAttribute('aria-expanded', String(open)); }
  const kbb = $('kb-btn'), kbl = $('kb-list');
  kbb.addEventListener('click', () => { const o = kbl.hidden; kbl.hidden = !o; kbb.setAttribute('aria-expanded', String(o)); });
  dbtn.addEventListener('click', () => dispOpen(dpan.hidden));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !dpan.hidden) { dispOpen(false); dbtn.focus(); } });
  document.addEventListener('click', e => { if (!dpan.hidden && !dpan.contains(e.target) && e.target !== dbtn) dispOpen(false); });
  dpan.querySelectorAll('button[data-size]').forEach(b => b.addEventListener('click', () => { pref.size = b.dataset.size; applyPref(true); }));
  dpan.querySelectorAll('button[data-spacing]').forEach(b => b.addEventListener('click', () => { pref.spacing = b.dataset.spacing; applyPref(true); }));
  dpan.querySelectorAll('button[data-font]').forEach(b => b.addEventListener('click', () => { pref.font = b.dataset.font; applyPref(true); }));
  $('pref-reset').addEventListener('click', () => { pref = { size: 'normal', spacing: 'normal', font: 'course', contrast: false, motion: false }; applyPref(true); });
  $('pref-contrast').addEventListener('change', e => { pref.contrast = e.target.checked; applyPref(true); });
  $('pref-motion').addEventListener('change', e => { pref.motion = e.target.checked; applyPref(true); });
  frame.addEventListener('load', applyToCourse);
  applyPref(false);

  /* The admin page and the player share this browser, so the player can honor the admin's Published, Unpublished and Archived choice here.
     People who already have saved progress can still open the course and finish it. Across devices this needs the shared store. */
  function offered() {
    let st = null;
    try { st = JSON.parse(localStorage.getItem('amberlms:admin:v1') || 'null'); } catch (e) { st = null; }
    const it = st && st.items && st.items[course.id];
    if (!it || (!it.deleted && it.status === 'published')) return true;
    let mine = null; try { mine = store.load(course.id); } catch (e) { mine = null; }
    return !it.deleted && !!mine;
  }
  function start() {
    if (!offered()) {
      frame.hidden = true;
      const p = document.createElement('section'); p.className = 'unavail'; p.setAttribute('aria-labelledby', 'ua-h');
      p.innerHTML = '<h2 id="ua-h">This course is not available right now</h2><p>It has been taken down. If you expected to find it here, ask the person who shared the link with you.</p>';
      frame.parentNode.appendChild(p);
      return;
    }
    window.API_1484_11 = window.makeLmsApi(course, store, kind => say(warn[kind]));
    frame.src = course.folder + 'index.html?v=' + Date.now();
  }
  start();

}());
