/* From We Should Hang Out Soon, by Amber Laidman. © 2026. https://amberlaidman.com/ */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const bySel = id => document.getElementById(id);

  /* If these files run on someone else's site, the page says it's a copy and points to the original.
     Not shown on her own site, in the private preview, on a saved file, or on translated and archived pages. */
  const host = location.hostname, HOME = 'https://amberlaidman.com/';
  if (host && !courseLms.on && !$('meta[name="claude:search"]') && !/(^|\.)(amberlaidman\.com|amberlaidman\.github\.io|claude\.ai|claudeusercontent\.com|translate\.goog)$|^(localhost|127\.0\.0\.1|web\.archive\.org)$/.test(host)) {
    const w = document.createElement('aside'); w.className = 'copied'; w.setAttribute('aria-label', 'About this copy');
    w.innerHTML = '<p>This is a copy. The original course is by Amber Laidman, at <a href="' + HOME + '">amberlaidman.com</a>.</p>';
    $('header.bar').before(w);
  }

  /* Lessons: one on screen at a time, addressed by the link's hash */
  const views = $$('.view');
  const menuBtn = bySel('menu-btn'), menuList = bySel('menu-list'), menuLabel = bySel('menu-label');
  const courseTitle = document.title;
  function closeMenu() { menuList.hidden = true; menuBtn.setAttribute('aria-expanded', 'false'); }
  /* The place and the finished lessons are kept on this device only, and only if the browser allows it */
  const KEY = 'hang-out-soon', lab = n => 'Chapter ' + n, full = v => lab(v.dataset.n) + ': ' + v.dataset.title;
  let mem = { at: {}, done: [] }, kept = false;
  try { mem = Object.assign(mem, JSON.parse(courseStore.getItem(KEY) || '{}')); } catch (err) { /* storage is off */ }
  /* A saved place can be older than the page. Keep only what still exists, so a changed section count never stops the course */
  if (!mem.at || typeof mem.at !== 'object') mem.at = {};
  if (!Array.isArray(mem.done)) mem.done = [];
  views.forEach(v => {
    const n = v.dataset.n, end = Math.max($$('.chunk', v).length - 1, 0);
    if (n && mem.at[n]) mem.at[n] = Math.min(Math.max(Math.trunc(+mem.at[n]) || 0, 0), end);
  });
  function save() {
    try { courseStore.setItem(KEY, JSON.stringify(mem)); kept = true; } catch (err) { kept = false; }
    bySel('saved').hidden = !kept || !mem.last;
  }
  const askBtn = bySel('ask-btn') || {};
  let penOn = false, pens = [];
  const links = n => $$('#menu-list > li > a, .toc a').filter(a => a.hash === '#chapter-' + n);
  function marks() {
    views.forEach(v => links(v.dataset.n).forEach(a => {
      const on = mem.done.includes(v.dataset.n), had = $('.tick', a);
      if (on && !had) a.insertAdjacentHTML('beforeend', '<span class="tick"><b aria-hidden="true">✓</b><span class="sr">, finished</span></span>');
      if (!on && had) had.remove();
    }));
    const k = mem.done.length;
    bySel('tally').textContent = k + ' of 6 chapters finished.' + (k < 6 ? ' The Chapters menu marks the ones you’ve finished.' : '');
  }
  function finish(n) { if (!mem.done.includes(n)) { mem.done.push(n); save(); marks(); } }
  /* Remembers the section, so the title page can offer the way back to it */
  function place(view, at) {
    const go = bySel('resume'), n = view.dataset.n;
    view.dataset.at = at;
    go.href = '#' + view.id + (at ? '-' + (at + 1) : ''); go.hidden = false; bySel('begin').hidden = true;
    go.textContent = 'Return to ' + lab(n) + (at ? ', ' + $$('.chunk', view)[at].dataset.name : '');
    mem.last = view.dataset.n; mem.at[mem.last] = at; save();
    subs(view);
  }
  /* The open lesson lists its sections in the menu */
  function subs(view) {
    $$('.subs', menuList).forEach(x => x.remove());
    const a = links(view.dataset.n).find(x => menuList.contains(x));
    const ol = document.createElement('ol'); ol.className = 'subs'; ol.setAttribute('aria-label', 'Sections in ' + lab(view.dataset.n));
    $$('.chunk', view).forEach(c => { const li = document.createElement('li'), l = document.createElement('a'); l.href = '#' + c.id; l.textContent = c.dataset.name; li.append(l); ol.append(li); });
    a.after(ol);
  }
  function here() {
    const seen = $$('.view.on .chunk').filter(c => c.classList.contains('on') && c.getBoundingClientRect().top < innerHeight / 3).pop() || $('.view.on .chunk');
    $$('.subs a').forEach(l => { if (seen && l.hash === '#' + seen.id) l.setAttribute('aria-current', 'location'); else l.removeAttribute('aria-current'); });
  }
  /* Links from Search, Key terms, Ask and My notes open the arrow or card their words sit behind */
  const unfold = e => { const a = e && e.closest('.acc-body[hidden]'), b = a && $('[aria-controls="' + a.id + '"]'); if (b) b.click(); return b; };
  const landOn = id => { const e = id && bySel(id); if (!e) return; unfold(e); const b = $('[aria-controls="' + id + '"]'); b.focus({ preventScroll: true }); b.scrollIntoView({ block: 'center' }); };
  function land(chunk) {
    const h = $('h2, p, blockquote', chunk);
    h.tabIndex = -1; h.focus({ preventScroll: true }); chunk.scrollIntoView({ block: 'start' });
  }
  // #chapter-3-4-2 opens the third activity in that section, so the decision map can link to it
  const ACT = 'form.q, .persona, .keep, .sliders';
  function show(focus) {
    const [, id, part, act] = location.hash.match(/^#(start|chapter-\d)(?:-(\d+)(?:-(\d+))?)?$/) || [];
    const target = views.find(v => v.id === id) || views[0];
    const parts = $$('.chunk', target), at = Math.min(Math.max((+part || 1) - 1, 0), Math.max(parts.length - 1, 0));
    parts.slice(0, at + 1).forEach(p => p.classList.add('on'));
    $$('dialog[open]').forEach(d => d.close());
    views.forEach(v => v.classList.toggle('on', v === target));
    const n = target.dataset.n;
    if (!n) penOff(); else if (penOn) wrap(target);
    askBtn.hidden = !n || penOn;
    menuLabel.innerHTML = n ? 'Chapter ' + n + '<span class="lg"> of 6</span>' : 'Chapters';
    document.title = n ? full(target) + ' | ' + courseTitle : courseTitle;
    $$('.subs', menuList).forEach(x => x.remove());
    $$('a', menuList).forEach(a => {
      if (a.hash === '#' + target.id) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    closeMenu();
    if (n) place(target, part ? at : +target.dataset.at || 0);
    if (n === '6' && pdfBtn) pdfAsk();
    document.dispatchEvent(new CustomEvent('lesson', { detail: n }));
    if (act) {
      const open = () => {
        const spot = $$(ACT, parts[at])[act - 1]; if (!spot) return land(parts[at]); unfold(spot);
        spot.dispatchEvent(new Event('spot', { bubbles: true }));
        const h = $('h3, legend', spot); h.tabIndex = -1; h.focus({ preventScroll: true }); h.style.scrollMarginTop = '2rem'; h.scrollIntoView({ block: 'start' });
      };
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', open, { once: true }); else open();
    } else if (at) land(parts[at]);
    else if (focus) { window.scrollTo(0, 0); $('h1', target).focus({ preventScroll: true }); }
  }
  window.addEventListener('hashchange', () => { if (location.hash !== '#main') show(true); });
  menuBtn.addEventListener('click', () => {
    const open = menuList.hidden;
    if (open) here();
    menuList.hidden = !open; menuBtn.setAttribute('aria-expanded', String(open));
  });
  $('.skip').addEventListener('click', e => { e.preventDefault(); $('.view.on h1').focus(); });
  menuList.addEventListener('click', e => { const a = e.target.closest('a'); if (a && a.hash === location.hash) show(true); });
  document.addEventListener('click', e => { if (!e.target.closest('.menu')) closeMenu(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !menuList.hidden) { closeMenu(); menuBtn.focus(); } });
  $('.menu').addEventListener('focusout', e => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) closeMenu(); });

  /* Continue blocks open the next section in place. Nothing has to be finished first, and the address keeps the section, so a reload returns to it */
  $$('.view.chapter').forEach(view => $$('.chunk', view).forEach((c, i, all) => {
    const bar = $('.cont', c);
    if (!bar) return;
    const open = list => {
      list.forEach(x => x.classList.add('on'));
      place(view, i + 1); history.replaceState(null, '', '#' + all[i + 1].id); land(all[i + 1]);
    };
    $('[data-cont]', bar).addEventListener('click', () => open([all[i + 1]]));
    $('[data-all]', bar).addEventListener('click', () => open(all));
  }));

  /* A lesson counts as finished once its last section is open and its end is on screen */
  if ('IntersectionObserver' in window) {
    const eye = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) finish(e.target.closest('.view').dataset.n); }));
    $$('.pager').forEach(p => eye.observe(p));
  }
  bySel('over').addEventListener('click', () => {
    mem = { at: {}, done: [] };
    try { courseStore.removeItem(KEY); } catch (err) { /* storage is off */ }
    $$('.chunk.on').forEach(c => c.classList.remove('on')); views.forEach(v => { delete v.dataset.at; });
    bySel('saved').hidden = true; bySel('resume').hidden = true; bySel('begin').hidden = false; marks();
    bySel('over-n').textContent = 'Your place and finished chapters are cleared. What you wrote in the course is still here.'; bySel('begin').focus();
  });

  /* Accordions open one entry at a time; reveal cards open independently */
  function setOpen(b, open) { b.setAttribute('aria-expanded', String(open)); bySel(b.getAttribute('aria-controls')).hidden = !open; }
  $$('[data-acc]').forEach(acc => {
    const bs = $$('h3 > button', acc);
    bs.forEach(b => b.addEventListener('click', () => {
      const open = b.getAttribute('aria-expanded') !== 'true', top = b.getBoundingClientRect().top;
      bs.forEach(x => setOpen(x, x === b && open));
      window.scrollBy({ top: b.getBoundingClientRect().top - top, behavior: 'instant' });
    }));
  });
  /* Cards turn over. The side facing away is hidden from the keyboard and screen readers, and focus follows the card */
  $$('[data-reveal]').forEach(b => {
    const back = bySel(b.getAttribute('aria-controls')), flip = open => { setOpen(b, open); (open ? back : b).focus({ preventScroll: true }); };
    back.tabIndex = -1;
    b.addEventListener('click', () => flip(true));
    back.addEventListener('click', e => { if (e.target.closest('.flipb') || !(penOn || e.target.closest('a,.sen.hl') || String(getSelection()))) flip(false); });
  });

  /* Dialogs: styles and serves */
  $$('[data-dialog]').forEach(b => b.addEventListener('click', () => {
    const d = bySel(b.dataset.dialog); d.showModal(); d.scrollTop = 0; $('h2', d).focus({ preventScroll: true });
    d.addEventListener('close', () => b.focus({ preventScroll: true }), { once: true });
  }));
  $$('dialog:not(#note)').forEach(d => {
    $('.close', d).addEventListener('click', () => d.close());
    d.addEventListener('click', e => { if (e.target === d) d.close(); });
    if ($('.dlg-top', d)) d.addEventListener('scroll', () => d.classList.toggle('moved', d.scrollTop > 2), { passive: true });
  });

  /* Search: looks through the course text on the page. Quiz, pour and scenario answers are left out so it can't give them away */
  const find = bySel('find'), findQ = bySel('find-q'), findN = bySel('find-n'), findR = bySel('find-r');
  const SKIP = '.q,.persona,.keep,.sliders,.recall,.cont,.pager,.rights,.takeaway,.rate,.tell,#rate-fb,.sr,svg,template,script';
  const LIKE = [['if-then', 'if then', 'implementation intention'], ['group chat', 'chat'], ['intention-action gap', 'intention action gap'], ['follow through', 'follow-through']];
  const SMALL = new Set('a an and are between can do does for from how i in is it make made of on or the to what when which who why with'.split(' '));
  let units;
  function words(el) {
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, t => t.parentElement.closest(SKIP + ',.close') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT);
    let o = ''; while (w.nextNode()) o += ' ' + w.currentNode.data;
    return o.replace(/\s+/g, ' ').replace(/ ([.,;:!?’”)])/g, '$1').trim();
  }
  const name = n => { const k = n.cloneNode(true); $$('i,em,.chev,svg', k).forEach(x => x.remove()); return words(k); };
  function index() {
    units = [];
    $$('.chunk').forEach(c => {
      const add = (title, text, el, open) => { if (text) units.push({ title: title || c.dataset.name, text, el, open, c }); };
      let head = '', group = null;
      $$('h2,.acc-item,.rcard,[role=tabpanel],[data-dialog],p,li,figcaption', c).forEach(el => {
        if (el.closest(SKIP)) return;
        const box = el.closest('.acc-item,.rcard,[role=tabpanel],[data-dialog]');
        if (box && box !== el) return;
        if (el.matches('h2')) { head = words(el); group = null; return; }
        if (!box) {
          if (el.matches('.label') || el.parentElement.closest('li')) return;
          if (group) group.text += ' ' + words(el); else { add(head, words(el), el); group = units[units.length - 1]; }
          return;
        }
        if (el.matches('.acc-item,.rcard')) { const b = $('button', el), n = $('.aname,.rname', b), y = $('.when b', b); add((y ? words(y) + ': ' : '') + name(n || b), words(el).replace(/ ?Flip back$/, ''), $('.rback', el) || b, () => { if (b.getAttribute('aria-expanded') !== 'true') b.click(); }); }
        else if (el.matches('[role=tabpanel]')) add(words($('h3', el)), words(el), $('h3', el), () => bySel(el.getAttribute('aria-labelledby')).click());
        else { const d = bySel(el.dataset.dialog); add(words($('h2', d)), words(d), el, () => el.click()); }
      });
    });
  }
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  function parts(q) {
    q = q.toLowerCase().replace(/[’']s\b/g, '').replace(/[?!.,"“”]/g, ' ').replace(/\bg ?(&|and|n) ?t\b/g, 'g&t');
    const out = [];
    LIKE.forEach(p => { const hit = p.find(x => q.includes(x)); if (hit) { q = q.replace(hit, ' '); out.push(p); } });
    const w = q.split(/\s+/).filter(Boolean), main = w.filter(x => !SMALL.has(x));
    (main.length || out.length ? main : w).forEach(x => out.push([x.length > 4 ? x.replace(/s$/, '') : x]));
    return out.map(p => new RegExp('(?<![\\p{L}\\p{N}])(?:' + p.map(esc).join('|') + ')', 'iu'));
  }
  function marked(text, res) {
    const all = new RegExp(res.map(r => r.source).join('|'), 'giu'), at = Math.max(0, text.search(all) - 50);
    let from = at ? text.indexOf(' ', at) + 1 : 0, s = text.slice(from, from + 170);
    if (from + 170 < text.length) s = s.replace(/\s\S*$/, '') + '…';
    const p = document.createElement('span'); p.className = 'bit'; if (from) p.append('…');
    let k = 0; for (const m of s.matchAll(all)) { const e = document.createElement('mark'); e.textContent = m[0]; p.append(s.slice(k, m.index), e); k = m.index + m[0].length; }
    p.append(s.slice(k)); return p;
  }
  function openUnit(u) {
    find.close();
    if (location.hash !== '#' + u.c.id) history.pushState(null, '', '#' + u.c.id);
    show(false);
    if (u.open) u.open();
    if (find.open || $('dialog[open]')) return;
    const e = u.el; if (!e.matches('button')) e.tabIndex = -1;
    e.focus({ preventScroll: true }); e.scrollIntoView({ block: 'center' });
  }
  function search() {
    const q = findQ.value.trim(); findR.textContent = '';
    const terms = $$('.terms > div', find), list = $('.terms', find);
    if (q.length < 2) { findN.textContent = ''; list.hidden = true; return; }
    if (!units) index();
    const res = parts(q), count = t => res.filter(r => r.test(t)).length;
    let hits = units.map((u, i) => ({ u, i, n: count(u.title + ' ' + u.text), t: count(u.title) })).filter(h => h.n);
    const best = Math.max(0, ...hits.map(h => h.n)); hits = hits.filter(h => h.n === best).sort((a, b) => b.t - a.t || a.i - b.i)
      .filter((h, i, all) => all.findIndex(x => x.u.title === h.u.title && x.u.c === h.u.c) === i);
    const top = hits.slice(0, 12);
    top.forEach(({ u }) => {
      const li = document.createElement('li'), b = document.createElement('button'), t = document.createElement('b'), w = document.createElement('i');
      b.type = 'button'; t.textContent = u.title; w.textContent = lab(u.c.closest('.view').dataset.n) + (u.title === u.c.dataset.name ? '' : ', ' + u.c.dataset.name);
      b.append(t, w, marked(u.text, res)); b.addEventListener('click', () => openUnit(u)); li.append(b); findR.append(li);
    });
    /* If the search names a key term, its meaning shows above the results */
    terms.forEach(t => { t.hidden = !hits.length || count($('dt', t).textContent) < res.length; });
    list.hidden = terms.every(t => t.hidden);
    findN.textContent = !hits.length ? 'Nothing in the course matches “' + q + '”. Try another word.' : hits.length > 12 ? 'Showing the first 12 of ' + hits.length + ' results.' : hits.length + (hits.length === 1 ? ' result.' : ' results.');
  }
  bySel('find-btn').addEventListener('click', () => { closeMenu(); find.showModal(); find.scrollTop = 0;
    /* On a touch screen the keyboard waits until someone selects the box */
    if (matchMedia('(pointer: coarse)').matches) { const t = bySel('find-t'); t.tabIndex = -1; t.focus({ preventScroll: true }); return; }
    findQ.focus(); findQ.select(); });
  find.addEventListener('close', () => setTimeout(() => { if (document.activeElement === document.body && !$('dialog[open]')) menuBtn.focus({ preventScroll: true }); }));
  findQ.addEventListener('input', search);
  findQ.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); const f = $('button', findR); if (f) f.focus(); } });
  find.addEventListener('click', e => { const a = e.target.closest('.terms a'); if (a) { e.preventDefault(); find.close(); if (a.hash !== location.hash) history.pushState(null, '', a.hash); show(true); landOn(a.dataset.open); } });

  /* The pen: highlights a sentence or keeps a note. Everything stays in this browser, apart from the saved place */
  const penBtn = bySel('pen-btn'), penBar = bySel('pen-bar'), penSay = bySel('pen-say'), noteDlg = bySel('note'), noteQ = bySel('note-q'), notesDlg = bySel('notes'), notesR = bySel('notes-r'), notesN = bySel('notes-n');
  const PKEY = KEY + '-notes', NOPEN = '.q,.persona,.keep,.sliders,.recall,.cont,.pager,.rights,.takeaway,.rate,.tell,#rate-fb,.sr,svg,template,script,.goals>p,.ask-line,.big,dialog,button,form,textarea,label,.label,.src,.status,figure,.do>b,[role=status]';
  let penNow = null, noteFor = null, noteBack = null, held = true;
  try { pens = JSON.parse(courseStore.getItem(PKEY) || '[]'); if (!Array.isArray(pens)) pens = []; } catch (err) { pens = []; }
  function keep() { try { courseStore.setItem(PKEY, JSON.stringify(pens)); held = true; } catch (err) { held = false; } }
  const tidy = s => s.replace(/\s+/g, ' ').trim();
  const sens = c => $$('.sen', c);
  /* Puts a span around each sentence the first time a lesson needs one */
  function wrap(view) {
    if (!view.dataset.pen) {
      view.dataset.pen = '1';
      $$('.chunk p,.chunk li,.chunk blockquote', view).forEach(el => {
        if (el.closest(NOPEN) || $('p,li,a,button,input,textarea,svg,img', el)) return;
        const text = el.textContent, cuts = [];
        for (const m of text.matchAll(/(?<!\b(?:Dr|St|Mr|Mrs|No|vs))[.!?][”’)]*\s+(?=[\p{Lu}“‘\d])/gu)) cuts.push(m.index + m[0].trimEnd().length, m.index + m[0].length);
        const nodes = [], w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n = 0;
        while (w.nextNode()) { nodes.push([w.currentNode, n]); n += w.currentNode.data.length; }
        const lead = text.length - text.trimStart().length, spans = [lead, ...cuts, text.trimEnd().length];
        const spot = at => { const k = nodes.filter(x => x[1] <= at && at <= x[1] + x[0].data.length).pop(); return [k[0], at - k[1]]; };
        for (let i = spans.length - 2; i >= 0; i -= 2) {
          if (spans[i + 1] - spans[i] < 2) continue;
          const r = document.createRange(), s = document.createElement('span'); s.className = 'sen';
          r.setStart(...spot(spans[i])); r.setEnd(...spot(spans[i + 1])); s.append(r.extractContents()); r.insertNode(s);
          nodes.length = 0; n = 0; const w2 = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); while (w2.nextNode()) { nodes.push([w2.currentNode, n]); n += w2.currentNode.data.length; }
        }
      });
    }
    paint(view);
  }
  const itemOf = s => { const c = s.closest('.chunk'), t = tidy(s.textContent), n = sens(c).filter(x => tidy(x.textContent) === t).indexOf(s); return pens.find(x => x.c === t && x.s === c.id && (x.n || 0) === n) || { fresh: true, s: c.id, c: t, n, t: '' }; };
  const senOf = x => { const c = bySel(x.s); return c && x.c ? sens(c).filter(s => tidy(s.textContent) === x.c)[x.n || 0] : null; };
  function paint(view) {
    if (!view.dataset.pen) return;
    const on = new Map(pens.filter(x => x.c && x.s.startsWith(view.id)).map(x => [senOf(x), x]));
    $$('.sen', view).forEach(s => {
      const x = on.get(s);
      s.classList.toggle('hl', !!x); s.classList.toggle('noted', !!(x && x.t));
      if (penOn || x) { s.tabIndex = 0; s.setAttribute('role', 'button'); s.setAttribute('aria-pressed', String(!!x)); }
      else ['tabindex', 'role', 'aria-pressed'].forEach(k => s.removeAttribute(k));
      if (x && x.t) s.setAttribute('aria-description', 'Has a note'); else s.removeAttribute('aria-description');
    });
  }
  function say(t) { penSay.textContent = t; bySel('pen-undo').hidden = !penNow; bySel('pen-note').textContent = penNow ? (penNow.t ? 'Edit note' : 'Add a note') : 'Write a note'; }
  const size = () => document.documentElement.style.setProperty('--pen', penOn ? penBar.offsetHeight + 'px' : '0px');
  function penGo() {
    penOn = true; penNow = null; penBtn.setAttribute('aria-pressed', 'true'); document.body.classList.add('pen-on');
    penBar.hidden = false; askBtn.hidden = true; wrap($('.view.on')); say('Select a sentence to highlight it.'); size();
  }
  function penOff() {
    if (!penOn) return;
    penOn = false; penNow = null; penBtn.setAttribute('aria-pressed', 'false'); document.body.classList.remove('pen-on');
    penBar.hidden = true; askBtn.hidden = !$('.view.on').dataset.n; views.forEach(paint); size();
  }
  penBtn.addEventListener('click', () => { closeMenu(); if (!$('.view.on').dataset.n) openNotes(penBtn); else if (penOn) penOff(); else penGo(); });
  bySel('pen-done').addEventListener('click', () => { penOff(); penBtn.focus({ preventScroll: true }); });
  addEventListener('resize', size);
  function drop(x) { pens = pens.filter(y => y !== x); keep(); views.forEach(paint); }
  function pick(s) {
    const x = itemOf(s);
    if (!penOn) { penGo(); }
    if (x.fresh) { delete x.fresh; pens.push(x); keep(); penNow = x; say(held ? 'Highlighted.' : 'Highlighted for now. This browser isn’t saving it.'); }
    else { penNow = x; say(x.t ? 'Your note: ' + (x.t.length > 90 ? x.t.slice(0, 90).replace(/\s\S*$/, '') + '…' : x.t) : 'This sentence is highlighted.'); }
    paint(s.closest('.view')); size();
  }
  const senAt = e => { const s = e.target.closest && e.target.closest('.sen'); return s && (penOn || s.classList.contains('hl')) ? s : null; };
  $('#main').addEventListener('click', e => {
    const s = senAt(e); if (!s) return;
    /* A mouse drag across several sentences highlights each one it touches */
    const g = getSelection();
    if (penOn && g && !g.isCollapsed) { const all = $$('.view.on .sen').filter(x => g.containsNode(x, true)); g.removeAllRanges(); if (all.length > 1) { all.forEach(x => { if (itemOf(x).fresh) pick(x); }); return; } }
    pick(s);
  });
  $('#main').addEventListener('keydown', e => { const s = senAt(e); if (s && e.target === s && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pick(s); } });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && penOn && !$('dialog[open]')) { penOff(); penBtn.focus({ preventScroll: true }); } });
  bySel('pen-undo').addEventListener('click', () => { const s = senOf(penNow); drop(penNow); penNow = null; say('Highlight removed.'); size(); (s || penBtn).focus({ preventScroll: true }); });
  const where = x => { const c = bySel(x.s); return c ? lab(c.closest('.view').dataset.n) + ', ' + c.dataset.name : ''; };
  function openNote(x, back) {
    noteFor = x; noteBack = back; bySel('note-at').textContent = where(x); const q = bySel('note-line'); q.textContent = x.c || ''; q.hidden = !x.c;
    noteQ.value = x.t || ''; noteDlg.showModal(); noteQ.focus();
  }
  bySel('pen-note').addEventListener('click', e => {
    const c = $$('.view.on .chunk').filter(k => k.classList.contains('on') && k.getBoundingClientRect().top < innerHeight / 2).pop() || $('.view.on .chunk');
    openNote(penNow || { s: c.id, t: '', fresh: true }, e.currentTarget);
  });
  bySel('note-x').addEventListener('click', () => noteDlg.close());
  bySel('note-f').addEventListener('submit', e => {
    e.preventDefault(); const t = noteQ.value.trim(), x = noteFor;
    if (!t && !x.c) { if (!x.fresh) drop(x); noteDlg.close(); return; }
    x.t = t; if (x.fresh) { delete x.fresh; pens.push(x); }
    keep(); views.forEach(paint); noteDlg.close();
    if (penOn) { say((t ? 'Note saved.' : 'Note removed.') + (held ? '' : ' This browser isn’t keeping it, so copy it from My notes.')); size(); }
    if (notesDlg.open) { list(); notesN.textContent = t ? 'Note saved.' : 'Note removed.'; }
  });
  noteDlg.addEventListener('close', () => { if (noteBack && noteBack.isConnected) noteBack.focus({ preventScroll: true }); else if (notesDlg.open) bySel('notes-t').focus(); });
  const order = () => { const cs = $$('.chunk'); return pens.map((x, i) => { const c = bySel(x.s), s = senOf(x); return { x, c, a: cs.indexOf(c), b: s ? sens(c).indexOf(s) : 1e6 + i }; }).filter(o => o.c).sort((p, q) => p.a - q.a || p.b - q.b); };
  function list() {
    [...new Set(pens.map(x => bySel(x.s)).filter(Boolean).map(c => c.closest('.view')))].forEach(wrap);
    notesR.textContent = ''; let last = null, ul;
    const all = order(); bySel('notes-b').hidden = !all.length;
    if (!all.length) { const p = document.createElement('p'); p.textContent = 'Nothing here yet. In any chapter, select the pen, then select a sentence to highlight it.'; notesR.append(p); }
    all.forEach(({ x, c }) => {
      const v = c.closest('.view');
      if (v !== last) { const h = document.createElement('h3'); h.textContent = full(v); ul = document.createElement('ul'); notesR.append(h, ul); last = v; }
      const li = document.createElement('li'), row = document.createElement('div'); row.className = 'row';
      if (x.c) { const q = document.createElement('blockquote'); q.textContent = x.c; li.append(q); }
      if (x.t) { const p = document.createElement('p'); p.className = 'mine'; p.textContent = x.t; li.append(p); }
      const what = (x.t || x.c).slice(0, 40), b = (t, f) => { const k = document.createElement('button'); k.type = 'button'; k.textContent = t; k.setAttribute('aria-label', t + ': ' + what); k.addEventListener('click', () => f(k)); row.append(k); };
      b('Go to ' + c.dataset.name, () => {
        notesDlg.close(); if (location.hash !== '#' + c.id) history.pushState(null, '', '#' + c.id); show(true); wrap(v);
        const s = senOf(x), acc = s && s.closest('[hidden]');
        if (acc && acc.id) { const o = $('[aria-controls="' + acc.id + '"]'); if (o) o.click(); }
        if (s) { s.focus({ preventScroll: true }); s.scrollIntoView({ block: 'center' }); }
      });
      b(x.t ? 'Edit note' : 'Add a note', k => openNote(x, k));
      b('Remove', () => { drop(x); if (penNow === x) { penNow = null; say('Select a sentence to highlight it.'); } list(); notesN.textContent = 'Removed.'; bySel('notes-t').focus(); });
      li.append(row); ul.append(li);
    });
  }
  function openNotes(back) { list(); notesN.textContent = ''; notesDlg.showModal(); notesDlg.scrollTop = 0; bySel('notes-t').focus({ preventScroll: true }); noteBack = null; notesDlg.addEventListener('close', () => { if (back.offsetParent && !document.activeElement.closest('.sen')) back.focus({ preventScroll: true }); }, { once: true }); }
  bySel('pen-list').addEventListener('click', e => openNotes(e.currentTarget));
  bySel('notes-copy').addEventListener('click', async () => {
    let last = null; const out = [courseTitle + ', my notes'];
    order().forEach(({ x, c }) => { const v = c.closest('.view'); if (v !== last) { out.push('', full(v)); last = v; } out.push('', c.dataset.name); if (x.c) out.push('“' + x.c.replace(/^“|”$/g, '') + '”'); if (x.t) out.push('Note: ' + x.t); });
    const t = out.join('\n'); let ok = false;
    try { await navigator.clipboard.writeText(t); ok = true; } catch (err) {
      const a = document.createElement('textarea'); a.value = t; a.setAttribute('aria-label', 'Your notes'); notesR.prepend(a); a.select(); try { ok = document.execCommand('copy'); } catch (e2) { ok = false; } if (ok) a.remove();
    }
    notesN.textContent = ok ? 'Copied. Paste it anywhere you keep notes.' : 'Your notes are in the box below. Copy them with your device’s copy command.';
  });
  pens.forEach(x => { const c = bySel(x.s); if (c) wrap(c.closest('.view')); });

  /* The course PDF, with the learner's own pages added at the back. It is put together in this browser, so the notes are never sent */
  const pdfBtn = bySel('pdf-btn'), pdfMine = bySel('pdf-mine'), pdfN = bySel('pdf-n');
  /* What the learner chose or wrote inside the lessons, read from the page */
  function wrote() {
    const val = t => ({ q: tidy(t.labels[0].textContent.replace(/^\d/, '')), a: t.value.trim() }), has = xs => xs.filter(x => x.a), out = [];
    const add = (at, name, items) => { if (items.length) out.push({ v: bySel(at).closest('.view'), name, items }); };
    const kept = JSON.parse((() => { try { return courseStore.getItem(KEY + '-mine'); } catch (err) { return ''; } })() || '{}');
    if (kept.type >= 0 && $('.presult[data-p="' + kept.type + '"]')) add('persona', 'Which one do you lean toward?', [{ q: 'You lean toward', a: $('.presult[data-p="' + kept.type + '"] h3').textContent }]);
    add('reflect', 'A moment of reflection', has([val(bySel('r-text'))]));
    add('gap', 'Your own gap', has([val(bySel('g-text'))]));
    add('plan', 'Make It Real', has([{ q: 'If', a: bySel('p-if').value.trim() }, { q: 'I will', a: bySel('p-will').value.trim() }]));
    if (Array.isArray(kept.sl)) add('sliders', 'One last honest check-in', $$('#sliders .sl').map((s, i) => ({ q: $('label', s).textContent, a: kept.sl[i] + ' out of 5' })));
    return out;
  }
  function pdfAsk() { const n = order().length + wrote().reduce((k, g) => k + g.items.length, 0); pdfMine.closest('label').hidden = bySel('pdf-own').hidden = !n; bySel('pdf-count').textContent = n + ' saved'; }
  /* practice.js puts saved answers back after this file runs, so count again once the page has loaded */
  if (pdfBtn) { window.addEventListener('load', pdfAsk); document.addEventListener('change', pdfAsk); }
  async function withNotes() {
    if (!window.PDFLib) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'pdf-lib.min.js'; s.onload = ok; s.onerror = no; document.head.append(s); });
    const { PDFDocument, PDFString, StandardFonts: F, rgb } = window.PDFLib, got = await fetch(pdfBtn.href);
    if (!got.ok) throw new Error('no pdf');
    const pdf = await PDFDocument.load(await got.arrayBuffer(), { updateMetadata: false });
    const head = await pdf.embedFont(F.TimesRoman), body = await pdf.embedFont(F.Helvetica), bold = await pdf.embedFont(F.HelveticaBold), ital = await pdf.embedFont(F.HelveticaOblique);
    const can = new Set(body.getCharacterSet()), ink = rgb(.12, .17, .12), soft = rgb(.29, .37, .28), gold = rgb(.77, .4, .23);
    let page, y, lost = false;
    const L = 64, W = 612 - 2 * L, turn = () => { page = pdf.addPage([612, 792]); y = 792 - 72; };
    const clean = t => [...t.normalize('NFC')].filter(c => { const o = c === '\n' || can.has(c.codePointAt(0)); if (!o) lost = true; return o; }).join('');
    const put = (t, font, size, o = {}) => {
      const x = L + (o.in || 0), wide = W - (o.in || 0), lead = size * 1.45, rows = [];
      clean(t).split('\n').forEach(para => {
        let row = '';
        para.split(' ').forEach(w => {
          while (font.widthOfTextAtSize(w, size) > wide) { let k = w.length; while (font.widthOfTextAtSize(w.slice(0, k), size) > wide) k--; if (row) rows.push(row); rows.push(w.slice(0, k)); row = ''; w = w.slice(k); }
          const next = row ? row + ' ' + w : w; if (font.widthOfTextAtSize(next, size) > wide) { rows.push(row); row = w; } else row = next;
        });
        rows.push(row);
      });
      if (y - lead * Math.min(rows.length, 2) - (o.keep || 0) < 64) turn();
      rows.forEach(r => { if (y - lead < 56) turn(); y -= lead; page.drawText(r, { x, y, size, font, color: o.color || ink }); if (o.rule) page.drawRectangle({ x: L, y: y - size * .3, width: 3, height: lead, color: gold }); });
      y -= o.gap || 0;
    };
    const base = pdf.getPageCount();
    /* the date in the PDF's own version code, so these pages always match the rest of the file */
    const day = /-(\d{4})(\d\d)(\d\d)-/.exec(pdf.getKeywords() || ''), asOf = day ? 'As of ' + new Date(Date.UTC(day[1], day[2] - 1, day[3])).toLocaleDateString('en-US', { timeZone: 'UTC', year: 'numeric', month: 'long', day: 'numeric' }) : '';
    const mine = wrote(), marked = order(); let last = null;
    if (mine.length) {
      turn(); put('What I wrote', head, 34, { gap: 6 }); put('My answers from ' + courseTitle, body, 12, { color: soft, gap: 14 });
      mine.forEach(g => {
        if (g.v !== last) { y -= 8; put(full(g.v), head, 20, { gap: 6, keep: 80 }); last = g.v; }
        put(g.name, bold, 13, { color: soft, gap: 6, keep: 50 });
        g.items.forEach(({ q, a }) => { put(q, bold, 11, { gap: 2, keep: 30 }); put(a, body, 12, { in: 14, rule: true, gap: 9 }); });
        y -= 8;
      });
      last = null;
    }
    if (marked.length) { turn(); put('My notes', head, 34, { gap: 6 }); put('Highlights and notes from ' + courseTitle, body, 12, { color: soft, gap: 14 }); }
    marked.forEach(({ x, c }) => {
      const v = c.closest('.view');
      if (v !== last) { y -= 8; put(full(v), head, 20, { gap: 6, keep: 80 }); last = v; }
      put(c.dataset.name, bold, 11, { color: soft, gap: 3, keep: 40 });
      if (x.c) put(x.c, ital, 12, { in: 14, rule: true, gap: 6 });
      if (x.t) put(x.t, body, 12, { gap: 6 });
      y -= 10;
    });
    pdf.getPages().slice(base).forEach((g, i) => { g.drawText('My pages', { x: L, y: 34, size: 9, font: body, color: soft }); const t = 'Page ' + (base + i + 1); g.drawText(t, { x: 612 - L - body.widthOfTextAtSize(t, 9), y: 34, size: 9, font: body, color: soft }); if (asOf) g.drawText(asOf, { x: 612 - L - body.widthOfTextAtSize(asOf, 9), y: 22.5, size: 9, font: body, color: soft });
      const up = 'Back to contents', wide = bold.widthOfTextAtSize(up, 9.5), x = (612 - wide) / 2, olive = rgb(.29, .41, .27);
      g.drawText(up, { x, y: 34, size: 9.5, font: bold, color: olive }); g.drawRectangle({ x, y: 32.2, width: wide, height: .7, color: olive });
      g.node.addAnnot(pdf.context.register(pdf.context.obj({ Type: 'Annot', Subtype: 'Link', F: 4, Border: [0, 0, 0], Rect: [231, 4, 381, 56], Dest: [pdf.getPage(1).ref, 'XYZ', 0, 792, 0], Contents: PDFString.of(up) }))); });
    return { blob: new Blob([await pdf.save()], { type: 'application/pdf' }), lost };
  }
  if (pdfBtn) pdfBtn.addEventListener('click', async e => {
    pdfN.textContent = ''; if (pdfMine.closest('label').hidden || !pdfMine.checked) return;
    e.preventDefault(); if (pdfBtn.getAttribute('aria-busy') === 'true') return;
    pdfBtn.setAttribute('aria-busy', 'true'); pdfN.textContent = 'Adding what you wrote…';
    try {
      const { blob, lost } = await withNotes(), a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = 'we-should-hang-out-soon-with-my-pages.pdf'; a.textContent = 'Open it here if it didn’t download';
      pdfN.textContent = 'Your PDF is ready, with what you wrote at the back.' + (lost ? ' A few characters, such as emoji, can’t be printed in it, so copy those from the course to keep them.' : '') + ' '; pdfN.append(a); a.click();
    } catch (err) { pdfN.textContent = 'What you wrote couldn’t be added this time. Clear the check box to download the course without it. Copy my plan and Copy my notes still work.'; }
    pdfBtn.removeAttribute('aria-busy');
  });

  /* How this course works, opened from the title page or the Chapters menu */
  $$('[data-how]').forEach(b => b.addEventListener('click', () => { const back = b.closest('.menu') ? menuBtn : b; closeMenu(); const d = bySel('how'); d.showModal(); d.scrollTop = 0; bySel('how-t').focus({ preventScroll: true }); d.addEventListener('close', () => back.focus({ preventScroll: true }), { once: true }); }));

  /* Light and dark. The choice stays on this device and is shared by every course in the kit */
  const mode = bySel('mode-btn'), html = document.documentElement;
  const modeName = () => { $('span', mode).textContent = html.dataset.mode === 'dark' ? 'Light mode' : 'Dark mode'; };
  mode.addEventListener('click', () => {
    const dark = html.dataset.mode !== 'dark';
    if (dark) html.dataset.mode = 'dark'; else delete html.dataset.mode;
    try { localStorage.setItem('course-mode', dark ? 'dark' : 'light'); } catch (err) { /* storage is off */ }
    modeName();
  });
  modeName();

  /* Questions with a reason for every choice */
  /* The helper: matches a typed question to answers written in the course. No AI, and nothing leaves the page */
  if (bySel('answers')) {
  const ask = bySel('ask'), askQ = bySel('ask-q'), log = bySel('ask-log'), tries = bySel('tries'), know = JSON.parse(bySel('answers').textContent);
  const ALIKE = { difference: 'differ', different: 'differ', distinguish: 'differ', versus: 'differ', vs: 'differ', compare: 'differ', friends: 'friend', friendship: 'friend', friendships: 'friend', buddy: 'friend', message: 'text', texting: 'text', texts: 'text', messages: 'text', texted: 'text', dm: 'text', invites: 'invite', invitation: 'invite', polls: 'poll', vote: 'poll', netflix: 'scroll', phone: 'scroll', scrolling: 'scroll', lonely: 'loneliness', alone: 'loneliness', private: 'saved', privacy: 'saved', biases: 'bias', optimistic: 'optimism', planning: 'plan', plans: 'plan', planned: 'plan', goals: 'goal', procrastinate: 'delay', procrastination: 'delay', postpone: 'delay', aging: 'older', age: 'older', small: 'smaller', tiny: 'smaller', hours: 'long', time: 'long', minutes: 'long' };
  const PLAIN = new Set('a an and are as at be been between by can could did do does for from get go goes had has have how i if in is it its just like me mean means my of on or please should so tell that the their them there they this to use used was we were what whats when where which who whos why will with would you your about explain know some someone am feel feeling'.split(' '));
  const stem = w => { w = ALIKE[w] || w; w = w.length > 4 ? w.replace(/(?:ing|ed|es|s|e)$/, '') : w.replace(/([^s])s$/, '$1'); return w; };
  const caps = s => s.replace(/(^| )(\p{L})/gu, m => m.toUpperCase());
  function toks(s) {
    s = s.toLowerCase().replace(/[’']/g, '').replace(/if[ -]then/g, 'ifthen').replace(/implementation intentions?/g, 'ifthen').replace(/intention[ -](?:action|behaviou?r)[ -]gap/g, 'gap').replace(/check(?:ing)?[ -](?:in|up)\b/g, 'checkin').replace(/future[ -](?:you|me|self)/g, 'futureyou').replace(/present[ -](?:you|me|self)/g, 'presentyou').replace(/[^\p{L}\p{N}.]+/gu, ' ').replace(/\.(?!\d)/g, ' ');
    return [...new Set(s.split(/\s+/).filter(w => w && !PLAIN.has(w)).map(stem))];
  }
  const asks = know.a.map(x => x.q.map(toks)), heavy = {};
  asks.forEach(q => new Set(q.flat()).forEach(w => { heavy[w] = (heavy[w] || 0) + 1; }));
  const weigh = l => l.reduce((n, w) => n + Math.log(1 + asks.length / (heavy[w] || 0.5)), 0);
  function answer(q) {
    const w = toks(q);
    if (!w.length) return null;
    let best = null, top = 0;
    asks.forEach((ways, i) => ways.forEach(k => {
      const both = weigh(w.filter(t => k.includes(t))); if (!both) return;
      const s = 0.65 * both / weigh(w) + 0.35 * both / weigh(k); if (s > top) { top = s; best = know.a[i]; }
    }));
    /* "X or Y" and "X versus Y": one answer for each side */
    if (top < 0.8 && w.includes(stem('differ'))) {
      const rest = w.filter(t => t !== stem('differ')), two = [];
      asks.forEach((ways, i) => { const k = ways[0]; if (k.length && know.a[i].q[0].split(' ').length < 4 && k.every(t => rest.includes(t)) && !two.some(j => asks[j][0].every(t => k.includes(t)))) two.push(i); });
      if (two.length === 2 && rest.every(t => two.some(i => asks[i][0].includes(t)))) {
        const [a, b] = two.map(i => know.a[i]);
        return { x: { a: [caps(a.q[0]) + ': ' + a.a[0], caps(b.q[0]) + ': ' + b.a[0]], s: a.s } };
      }
    }
    if (top >= 0.62) return { x: best };
    /* Otherwise the course's own sentences, but only when one holds every main word of the question */
    if (!units) index();
    let line = null, least = 1e9;
    $$('.chunk p').forEach(p => {
      if (p.closest(SKIP) || p.matches('.src,.label')) return;
      words(p).split(/(?<=[.!?”]) (?=[\p{Lu}“])/u).forEach(s => {
        const t = toks(s); if (s.length > 40 && s.length < 420 && /[.!?”]$/.test(s) && t.length < least && w.every(x => t.includes(x))) { line = s; least = t.length; }
      });
    });
    const unit = line && units.find(u => u.text.includes(line));
    return unit ? { line, unit } : null;
  }
  function bubble(cls, lines) { const d = document.createElement('div'); d.className = cls; if (lines.length > 3) { const u = document.createElement('ul'); lines.forEach(l => { const li = document.createElement('li'); li.textContent = l; u.append(li); }); d.append(u); } else lines.forEach(l => { const p = document.createElement('p'); p.textContent = l; d.append(p); }); log.append(d); return d; }
  function hop(id, part) { ask.close(); if (location.hash !== '#' + id) history.pushState(null, '', '#' + id); show(true); landOn(part); }
  /* Three more questions wait under every answer: this lesson's first, then the nearest lessons' */
  const URGENT = /\b(?:suicid\w*|kill(?:ing)? myself|end(?:ing)? (?:my life|it all)|want to die|wanna die|better off dead|don.?t want to (?:live|be alive|be here)|hurt(?:ing)? myself|harm(?:ing)? myself|self[ -]harm\w*|no reason to live)\b/i;
  const asked = new Set(), touch = matchMedia('(pointer: coarse)');
  function offer(n) {
    const near = Object.keys(know.t).sort((a, b) => Math.abs(a - n) - Math.abs(b - n) || a - b).flatMap(k => know.t[k]).filter(q => !asked.has(q)).slice(0, 3);
    tries.textContent = ''; tries.hidden = !near.length;
    if (asked.size && near.length) { const p = document.createElement('p'); p.textContent = 'You could also ask'; tries.append(p); }
    near.forEach(q => { const b = document.createElement('button'); b.type = 'button'; b.textContent = q; b.addEventListener('click', () => reply(q)); tries.append(b); });
    log.append(tries);
  }
  function reply(q, typed) {
    asked.add(q);
    const mine = bubble('asked', [q]), r = answer(q);
    if (URGENT.test(q)) {
      bubble('said', ['This box can only answer from the course, and what you’re describing deserves a real person.', 'If you’re in the US, you can call or text 988 at any time to reach the 988 Suicide & Crisis Lifeline. If you’re in immediate danger, call 911 or your local emergency number.']);
    } else if (!r) {
      const d = bubble('said', ['I couldn’t find that in this course. Try asking it another way, or search the course for a word.']), b = document.createElement('button');
      b.type = 'button'; b.textContent = 'Search the course'; b.addEventListener('click', () => { ask.close(); bySel('find-btn').click(); }); d.append(b);
    } else {
      const d = bubble('said', r.x ? r.x.a : ['I don’t have an answer written for that, but this line in the course may help.', r.line]), c = r.x ? bySel('chapter-' + r.x.s.split('#')[0]) : r.unit.c, a = document.createElement('a');
      a.href = '#' + c.id; a.textContent = lab(c.closest('.view').dataset.n) + ', ' + c.dataset.name;
      a.addEventListener('click', e => { e.preventDefault(); if (r.x) { hop(c.id, r.x.s.split('#')[1]); } else { ask.close(); openUnit(r.unit); } }); d.append(a);
    }
    offer(askN);
    /* The keyboard only stays up for someone typing on a real one */
    if (!typed || touch.matches) { const d = tries.previousElementSibling; d.tabIndex = -1; askQ.blur(); d.focus({ preventScroll: true }); }
    log.scrollTop += mine.getBoundingClientRect().top - log.getBoundingClientRect().top - 12;
  }
  let askN;
  bySel('ask-btn').addEventListener('click', () => {
    closeMenu(); const n = $('.view.on').dataset.n;
    if (askN !== n) {
      askN = n; offer(n);
    }
    ask.showModal(); bySel('ask-t').focus({ preventScroll: true }); if (!tries.hidden) log.scrollTop = log.scrollHeight;
  });
  bySel('ask-f').addEventListener('submit', e => { e.preventDefault(); const q = askQ.value.trim(); if (!q) { askQ.focus(); return; } askQ.value = ''; reply(q, true); });
  /* On a phone, touching the conversation puts the keyboard away, and the box stays above the keyboard while it is open */
  log.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' && document.activeElement === askQ) askQ.blur(); });
  const seen = window.visualViewport;
  if (seen) {
    const fit = () => { const kb = ask.open ? Math.max(0, innerHeight - seen.height - seen.offsetTop) : 0; ask.style.setProperty('--kb', (kb > 80 ? kb : 0) + 'px'); };
    seen.addEventListener('resize', fit); seen.addEventListener('scroll', fit); ask.addEventListener('close', fit);
  }
  }


  /* Closing questions: counted without a name by the site's visit counter, which only runs on the live page */
  const rate = bySel('rate');
  if (rate) rate.addEventListener('submit', e => {
    e.preventDefault();
    const fb = bySel('rate-fb'), picks = $$('input:checked', rate), gc = window.goatcounter;
    if (!picks.length) { fb.className = 'fb mid'; fb.textContent = 'Both questions are optional. Select an answer to send one.'; return; }
    if (!(gc && gc.count)) { fb.className = 'fb mid'; fb.textContent = $('meta[name="claude:search"]') ? 'Sending is off in this private preview. It works on the finished course page.' : 'Your answers couldn’t be sent from this page. The form below still works.'; return; }
    picks.forEach(i => {
      const f = i.closest('[data-q]'), c = rate.dataset.course;
      gc.count({ path: c + '-' + f.dataset.q + '-' + i.value, title: courseTitle.split(' — ')[0] + ': ' + $('legend', f.parentElement).textContent + ' ' + $('span', i.parentElement).firstChild.data, event: true });
    });
    fb.className = 'fb'; fb.textContent = 'Thank you. Your answers were sent with no name attached.'; rate.hidden = true; fb.focus();
  });

  $$('form.q').forEach(f => f.addEventListener('submit', e => {
    e.preventDefault();
    const pick = $('input:checked', f), fb = $('.fb', f);
    if (!pick) { fb.className = 'fb mid'; fb.textContent = 'Select an answer first.'; return; }
    fb.className = 'fb' + (pick.value === f.dataset.answer ? '' : ' mid');
    fb.innerHTML = $('template[data-for="' + pick.value + '"]', f).innerHTML.replace('<p>', '<p><b>' + (pick.value === f.dataset.answer ? 'That’s the one.' : 'Not the best fit here.') + '</b> ');
  }));
  $$('form.q input').forEach(i => i.addEventListener('change', () => { $('.fb', i.form).textContent = ''; }));

  /* Opens each lesson as it was left; the title page still comes first, with the way back on it */
  views.forEach(v => {
    const at = mem.at[v.dataset.n];
    if (at) { v.dataset.at = at; $$('.chunk', v).slice(0, at + 1).forEach(c => c.classList.add('on')); }
  });
  const last = views.find(v => mem.last && v.dataset.n === String(mem.last));
  if (last) place(last, +last.dataset.at || 0);
  marks();
  show(false);
}());
