/* From The Genus Gin, by Amber Laidman. https://amberlaidman.com/genus-gin/ */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const bySel = id => document.getElementById(id);

  /* If these files run on someone else's site, the page says it's a copy and points to the original.
     Not shown on her own site, in the private preview, on a saved file, or on translated and archived pages. */
  const host = location.hostname, HOME = 'https://amberlaidman.com/genus-gin/';
  if (host && !courseLms.on && !$('meta[name="claude:search"]') && !/(^|\.)(amberlaidman\.com|amberlaidman\.github\.io|claude\.ai|claudeusercontent\.com|translate\.goog)$|^(localhost|127\.0\.0\.1|web\.archive\.org)$/.test(host)) {
    const w = document.createElement('aside'); w.className = 'copied'; w.setAttribute('aria-label', 'About this copy');
    w.innerHTML = '<p>This is a copy. The original course is by Amber Laidman, at <a href="' + HOME + '">amberlaidman.com/genus-gin</a>.</p>';
    $('header.bar').before(w);
  }

  /* Chapters: one on screen at a time, addressed by the link's hash */
  const views = $$('.view');
  const menuBtn = bySel('menu-btn'), menuList = bySel('menu-list'), menuLabel = bySel('menu-label');
  const courseTitle = document.title;
  function closeMenu() { menuList.hidden = true; menuBtn.setAttribute('aria-expanded', 'false'); }
  /* The place and the finished chapters are kept on this device only, and only if the browser allows it */
  const KEY = 'genus-gin';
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
    go.textContent = 'Return to Chapter ' + n + (at ? ', ' + $$('.chunk', view)[at].dataset.name : '');
    mem.last = view.dataset.n; mem.at[mem.last] = at; save();
    subs(view);
  }
  /* The open chapter lists its sections in the menu */
  function subs(view) {
    $$('.subs', menuList).forEach(x => x.remove());
    const a = links(view.dataset.n).find(x => menuList.contains(x));
    const ol = document.createElement('ol'); ol.className = 'subs'; ol.setAttribute('aria-label', 'Sections in Chapter ' + view.dataset.n);
    $$('.chunk', view).forEach(c => { const li = document.createElement('li'), l = document.createElement('a'); l.href = '#' + c.id; l.textContent = c.dataset.name; li.append(l); ol.append(li); });
    a.after(ol);
  }
  function here() {
    const seen = $$('.view.on .chunk').filter(c => c.classList.contains('on') && c.getBoundingClientRect().top < innerHeight / 3).pop() || $('.view.on .chunk');
    $$('.subs a').forEach(l => { if (seen && l.hash === '#' + seen.id) l.setAttribute('aria-current', 'location'); else l.removeAttribute('aria-current'); });
  }
  function land(chunk) {
    const h = $('h2, p', chunk);
    h.tabIndex = -1; h.focus({ preventScroll: true }); chunk.scrollIntoView({ block: 'start' });
  }
  function show(focus) {
    const [, id, part] = location.hash.match(/^#(start|chapter-\d)(?:-(\d+))?$/) || [];
    const target = views.find(v => v.id === id) || views[0];
    const parts = $$('.chunk', target), at = Math.min(Math.max((+part || 1) - 1, 0), Math.max(parts.length - 1, 0));
    parts.slice(0, at + 1).forEach(p => p.classList.add('on'));
    $$('dialog[open]').forEach(d => d.close());
    views.forEach(v => v.classList.toggle('on', v === target));
    const n = target.dataset.n;
    if (!n) penOff(); else if (penOn) wrap(target);
    bySel('ask-btn').hidden = !n || penOn;
    menuLabel.innerHTML = n ? '<span class="lg">Chapter ' + n + ' of 6</span><span class="sm">Ch. ' + n + ' of 6</span>' : 'Chapters';
    document.title = n ? 'Chapter ' + n + ': ' + target.dataset.title + ' — The Genus Gin' : courseTitle;
    $$('.subs', menuList).forEach(x => x.remove());
    $$('a', menuList).forEach(a => {
      if (a.hash === '#' + target.id) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    closeMenu();
    if (n) place(target, part ? at : +target.dataset.at || 0);
    if (n === '6') { recall(); pdfAsk(); }
    if (at) land(parts[at]);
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

  /* A chapter counts as finished once its last section is open and its end is on screen */
  if ('IntersectionObserver' in window) {
    const eye = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) finish(e.target.closest('.view').dataset.n); }));
    $$('.pager').forEach(p => eye.observe(p));
  }
  bySel('over').addEventListener('click', () => {
    mem = { at: {}, done: [] };
    try { courseStore.removeItem(KEY); } catch (err) { /* storage is off */ }
    $$('.chunk.on').forEach(c => c.classList.remove('on')); views.forEach(v => { delete v.dataset.at; });
    bySel('saved').hidden = true; bySel('resume').hidden = true; bySel('begin').hidden = false; marks();
    bySel('over-n').textContent = 'Your place and finished chapters are cleared.'; bySel('begin').focus();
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
  $$('[data-reveal]').forEach(b => b.addEventListener('click', () => setOpen(b, b.getAttribute('aria-expanded') !== 'true')));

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
  const SKIP = '.quiz,.pour,.stepper,.design,.cont,.pager,.sources,.rights,.finish,.rate,.tell,.panel[hidden]:not([role]),.sr,.mix,svg,template,script';
  const LIKE = [['gin and tonic', 'g&t'], ['genever', 'jenever'], ['vapor', 'vapour'], ['flavor', 'flavour'], ['color', 'colour']];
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
        if (el.matches('.acc-item,.rcard')) { const b = $('button', el), n = $('.rback .rname', el) || $('.aname,.rname', b), y = $('.when b', b); add((y ? words(y) + ': ' : '') + name(n || b), words(el), b, () => { if (b.getAttribute('aria-expanded') !== 'true') b.click(); }); }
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
      b.type = 'button'; t.textContent = u.title; w.textContent = 'Chapter ' + u.c.closest('.view').dataset.n + (u.title === u.c.dataset.name ? '' : ', ' + u.c.dataset.name);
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
  find.addEventListener('click', e => { const a = e.target.closest('.terms a'); if (a) { find.close(); if (a.hash === location.hash) show(true); } });

  /* The pen: highlights a sentence or keeps a note. Everything stays in this browser, apart from the saved place */
  const penBtn = bySel('pen-btn'), penBar = bySel('pen-bar'), penSay = bySel('pen-say'), noteDlg = bySel('note'), noteQ = bySel('note-q'), notesDlg = bySel('notes'), notesR = bySel('notes-r'), notesN = bySel('notes-n');
  const PKEY = KEY + '-notes', NOPEN = '.objectives>p,.quiz,.pour,.stepper,.design,.cont,.pager,.sources,.rights,.finish,.rate,.tell,.ph,dialog,button,form,textarea,label,.label,.src,.sr,.tags,.status,figure,svg,[role=status]';
  let penNow = null, noteFor = null, noteBack = null, held = true;
  try { pens = JSON.parse(courseStore.getItem(PKEY) || '[]'); if (!Array.isArray(pens)) pens = []; } catch (err) { pens = []; }
  function keep() { try { courseStore.setItem(PKEY, JSON.stringify(pens)); held = true; } catch (err) { held = false; } }
  const tidy = s => s.replace(/\s+/g, ' ').trim();
  const sens = c => $$('.sen', c);
  /* Puts a span around each sentence the first time a chapter needs one */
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
    penBar.hidden = false; bySel('ask-btn').hidden = true; wrap($('.view.on')); say('Select a sentence to highlight it.'); size();
  }
  function penOff() {
    if (!penOn) return;
    penOn = false; penNow = null; penBtn.setAttribute('aria-pressed', 'false'); document.body.classList.remove('pen-on');
    penBar.hidden = true; bySel('ask-btn').hidden = !$('.view.on').dataset.n; views.forEach(paint); size();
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
  const where = x => { const c = bySel(x.s); return c ? 'Chapter ' + c.closest('.view').dataset.n + ', ' + c.dataset.name : ''; };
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
      if (v !== last) { const h = document.createElement('h3'); h.textContent = 'Chapter ' + v.dataset.n + ': ' + v.dataset.title; ul = document.createElement('ul'); notesR.append(h, ul); last = v; }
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
    let last = null; const out = [courseTitle.split(' — ')[0] + ', my notes'];
    order().forEach(({ x, c }) => { const v = c.closest('.view'); if (v !== last) { out.push('', 'Chapter ' + v.dataset.n + ': ' + v.dataset.title); last = v; } out.push('', c.dataset.name); if (x.c) out.push('“' + x.c.replace(/^“|”$/g, '') + '”'); if (x.t) out.push('Note: ' + x.t); });
    const t = out.join('\n'); let ok = false;
    try { await navigator.clipboard.writeText(t); ok = true; } catch (err) {
      const a = document.createElement('textarea'); a.value = t; a.setAttribute('aria-label', 'Your notes'); notesR.prepend(a); a.select(); try { ok = document.execCommand('copy'); } catch (e2) { ok = false; } if (ok) a.remove();
    }
    notesN.textContent = ok ? 'Copied. Paste it anywhere you keep notes.' : 'Your notes are in the box below. Copy them with your device’s copy command.';
  });
  pens.forEach(x => { const c = bySel(x.s); if (c) wrap(c.closest('.view')); });

  /* The course PDF, with the learner's own pages added at the back. It is put together in this browser, so the notes are never sent */
  const pdfBtn = bySel('pdf-btn'), pdfMine = bySel('pdf-mine'), pdfN = bySel('pdf-n');
  function pdfAsk() { const n = order().length; pdfMine.closest('label').hidden = !n; bySel('pdf-count').textContent = n + ' saved'; }
  async function withNotes() {
    if (!window.PDFLib) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'pdf-lib.min.js'; s.onload = ok; s.onerror = no; document.head.append(s); });
    const { PDFDocument, PDFString, StandardFonts: F, rgb } = window.PDFLib, got = await fetch(pdfBtn.href);
    if (!got.ok) throw new Error('no pdf');
    const pdf = await PDFDocument.load(await got.arrayBuffer(), { updateMetadata: false });
    const head = await pdf.embedFont(F.TimesRoman), body = await pdf.embedFont(F.Helvetica), bold = await pdf.embedFont(F.HelveticaBold), ital = await pdf.embedFont(F.HelveticaOblique);
    const can = new Set(body.getCharacterSet()), ink = rgb(.05, .12, .1), soft = rgb(.25, .31, .28), gold = rgb(.79, .66, .3);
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
    turn(); put('My notes', head, 34, { gap: 6 }); put('Highlights and notes from ' + courseTitle.split(' — ')[0], body, 12, { color: soft, gap: 14 });
    let last = null;
    order().forEach(({ x, c }) => {
      const v = c.closest('.view');
      if (v !== last) { y -= 8; put('Chapter ' + v.dataset.n + ': ' + v.dataset.title, head, 20, { gap: 6, keep: 80 }); last = v; }
      put(c.dataset.name, bold, 11, { color: soft, gap: 3, keep: 40 });
      if (x.c) put(x.c, ital, 12, { in: 14, rule: true, gap: 6 });
      if (x.t) put(x.t, body, 12, { gap: 6 });
      y -= 10;
    });
    pdf.getPages().slice(base).forEach((g, i) => { g.drawText('My notes', { x: L, y: 34, size: 9, font: body, color: soft }); const t = 'Page ' + (base + i + 1); g.drawText(t, { x: 612 - L - body.widthOfTextAtSize(t, 9), y: 34, size: 9, font: body, color: soft }); if (asOf) g.drawText(asOf, { x: 612 - L - body.widthOfTextAtSize(asOf, 9), y: 22.5, size: 9, font: body, color: soft });
      const up = 'Back to contents', wide = bold.widthOfTextAtSize(up, 9.5), x = (612 - wide) / 2, olive = rgb(.42, .33, .08);
      g.drawText(up, { x, y: 34, size: 9.5, font: bold, color: olive }); g.drawRectangle({ x, y: 32.2, width: wide, height: .7, color: olive });
      g.node.addAnnot(pdf.context.register(pdf.context.obj({ Type: 'Annot', Subtype: 'Link', F: 4, Border: [0, 0, 0], Rect: [231, 4, 381, 56], Dest: [pdf.getPage(1).ref, 'XYZ', 0, 792, 0], Contents: PDFString.of(up) }))); });
    return { blob: new Blob([await pdf.save()], { type: 'application/pdf' }), lost };
  }
  pdfBtn.addEventListener('click', async e => {
    pdfN.textContent = ''; if (pdfMine.closest('label').hidden || !pdfMine.checked) return;
    e.preventDefault(); if (pdfBtn.getAttribute('aria-busy') === 'true') return;
    pdfBtn.setAttribute('aria-busy', 'true'); pdfN.textContent = 'Adding your notes…';
    try {
      const { blob, lost } = await withNotes(), a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = 'the-genus-gin-with-my-notes.pdf'; a.textContent = 'Open it here if it didn’t download';
      pdfN.textContent = 'Your PDF is ready, with your notes at the back.' + (lost ? ' A few characters, such as emoji, can’t be printed in it, so use Copy my notes to keep those.' : '') + ' '; pdfN.append(a); a.click();
    } catch (err) { pdfN.textContent = 'Your notes couldn’t be added this time. Clear the check box to download the course without them, and use Copy my notes to keep them.'; }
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

  /* The shaker: matches a typed question to answers written in the course. No AI, and nothing leaves the page */
  const ask = bySel('ask'), askQ = bySel('ask-q'), log = bySel('ask-log'), tries = bySel('tries'), know = JSON.parse(bySel('answers').textContent);
  const ALIKE = { jenever: 'genever', vapour: 'vapor', infused: 'infusion', difference: 'differ', different: 'differ', distinguish: 'differ', versus: 'differ', vs: 'differ', compare: 'differ', compared: 'differ', purple: 'blue', shift: 'change', turn: 'change', turns: 'change', strength: 'strong', stronger: 'strong', strongest: 'strong', invented: 'invent', inventor: 'invent', invention: 'invent', created: 'invent', origins: 'origin', originate: 'origin', began: 'origin', begin: 'origin', start: 'origin', build: 'make', mix: 'make', recipe: 'make', prepare: 'make', making: 'make', produced: 'made', types: 'styles', type: 'styles', kinds: 'styles', kind: 'styles', customer: 'client', customers: 'client', guest: 'client', guests: 'client', say: 'talk', recommend: 'best', good: 'best', better: 'best', suggest: 'best', alcohol: 'abv', percent: 'abv', percentage: 'abv', proof: 'abv', whiskey: 'whisky', hate: 'hates', dislike: 'hates', flavour: 'flavor', taste: 'flavor', tastes: 'flavor', garnishes: 'garnish', cocktails: 'cocktail', colour: 'color' };
  const PLAIN = new Set('a an and are as at be been between by can could did do does for from get go goes had has have how i if in is it its just like me mean means my of on or please should so tell that the their them there they this to use used was we were what whats when where which who whos why will with would you your about explain know some someone gin'.split(' '));
  const stem = w => { w = ALIKE[w] || w; w = w.length > 4 ? w.replace(/(?:ing|ed|es|s|e)$/, '') : w.replace(/([^s])s$/, '$1'); return w; };
  const caps = s => s.replace(/(^| )(\p{L})/gu, m => m.toUpperCase());
  function toks(s) {
    s = s.toLowerCase().replace(/[’']/g, '').replace(/\bg ?(?:&|and|n) ?ts?\b/g, 'gin and tonic').replace(/\b(?:dont|doesnt|not|never) (?:really )?like/g, 'hates').replace(/[^\p{L}\p{N}.]+/gu, ' ').replace(/\.(?!\d)/g, ' ');
    return [...new Set(s.split(/\s+/).filter(w => w && !PLAIN.has(w)).map(stem))];
  }
  /* The botanical cards answer for themselves: "What does cardamom taste like?" */
  $$('.rcard').forEach(card => {
    const n = $('.rback .rname', card), t = $$('.rback .tags li', card).map(words);
    if (n && t.length) know.a.push({ q: [words(n), 'what is ' + words(n), 'what does ' + words(n) + ' taste like'], a: [words(n) + '. Flavor profile: ' + t.join(', ').toLowerCase().replace(/^./, c => c.toUpperCase()).replace(/\bph\b/g, 'pH') + '.'], s: card.closest('.chunk').id.slice(8), o: $('button', card) });
  });
  const asks = know.a.map(x => x.q.map(toks)), heavy = {};
  asks.forEach(q => new Set(q.flat()).forEach(w => { heavy[w] = (heavy[w] || 0) + 1; }));
  const weigh = l => l.reduce((n, w) => n + Math.log(1 + asks.length / (heavy[w] || 0.5)), 0);
  function answer(q) {
    const w = toks(q);
    if (!w.length) return /\bgin\b/i.test(q) ? { x: know.a[0] } : null;
    if (/\b(?:pronounc|buy|calori|gluten|cost)/i.test(q)) return null;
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
  function bubble(cls, lines) { const d = document.createElement('div'); d.className = cls; lines.forEach(l => { const p = document.createElement('p'); p.textContent = l; d.append(p); }); log.append(d); return d; }
  function hop(id, dlg) {
    ask.close(); if (location.hash !== '#' + id) history.pushState(null, '', '#' + id); show(true);
    if (dlg) $('[data-dialog=' + dlg + ']').click();
  }
  /* Three more questions wait under every answer: this chapter's first, then the nearest chapters' */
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
    if (!r) {
      const d = bubble('said', ['I couldn’t find that in this course. Try asking it another way, or search the course for a word.']), b = document.createElement('button');
      b.type = 'button'; b.textContent = 'Search the course'; b.addEventListener('click', () => { ask.close(); bySel('find-btn').click(); }); d.append(b);
    } else {
      const d = bubble('said', r.x ? r.x.a : ['I don’t have an answer written for that, but this line in the course may help.', r.line]), c = r.x ? bySel('chapter-' + r.x.s) : r.unit.c, a = document.createElement('a');
      a.href = '#' + c.id; a.textContent = 'Chapter ' + c.closest('.view').dataset.n + ', ' + c.dataset.name;
      a.addEventListener('click', e => { e.preventDefault(); if (r.x) { hop(c.id, r.x.d); const o = r.x.o; if (o) { if (o.getAttribute('aria-expanded') !== 'true') o.click(); o.focus({ preventScroll: true }); o.scrollIntoView({ block: 'center' }); } } else { ask.close(); openUnit(r.unit); } }); d.append(a);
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

  /* Closing questions: counted without a name by the site's visit counter, which only runs on the live page */
  const rate = bySel('rate');
  if (rate) rate.addEventListener('submit', e => {
    e.preventDefault();
    const fb = bySel('rate-fb'), picks = $$('input:checked', rate), gc = window.goatcounter;
    if (!picks.length) { fb.className = 'fb mid'; fb.textContent = 'Both questions are optional. Select an answer to send one.'; return; }
    if (!(gc && gc.count)) { fb.className = 'fb mid'; fb.textContent = 'Your answers couldn’t be sent from this page. The form below still works.'; return; }
    picks.forEach(i => {
      const f = i.closest('fieldset'), c = rate.dataset.course;
      gc.count({ path: c + '-' + f.dataset.q + '-' + i.value, title: courseTitle.split(' — ')[0] + ': ' + $('legend', f).textContent + ' ' + $('span', i.parentElement).firstChild.data, event: true });
    });
    fb.className = 'fb'; fb.textContent = 'Thank you. Your answers were sent with no name attached.'; rate.hidden = true; fb.focus();
  });

  /* Chapter 1 reflection, kept only in this open page */
  const ref = bySel('reflection'), refStatus = bySel('ref-status');
  bySel('ref-copy').addEventListener('click', async () => {
    const t = ref.value.trim();
    if (!t) { refStatus.textContent = 'Write a response first, then copy it.'; ref.focus(); return; }
    let ok = false;
    try { await navigator.clipboard.writeText(t); ok = true; } catch (err) {
      ref.select(); try { ok = document.execCommand('copy'); } catch (e2) { ok = false; }
    }
    refStatus.textContent = ok ? 'Copied — save it somewhere you’ll find it. We’ll revisit this in Chapter 6.' : 'Your response is selected. Copy it with your device’s copy command.';
  });
  bySel('ref-clear').addEventListener('click', () => { ref.value = ''; refStatus.textContent = 'Cleared.'; ref.focus(); });
  function recall() { const t = ref.value.trim(); bySel('recall').hidden = !t; bySel('recall-text').textContent = t; }

  /* Chapter 2 quiz */
  $$('form.q').forEach(f => f.addEventListener('submit', e => {
    e.preventDefault();
    const pick = $('input:checked', f), fb = $('.fb', f);
    if (!pick) { fb.className = 'fb mid'; fb.textContent = 'Select an answer first.'; return; }
    const right = pick.value === f.dataset.answer;
    fb.className = 'fb' + (right ? '' : ' bad');
    if (right) fb.innerHTML = $('.ok', f).innerHTML; else fb.textContent = pick.dataset.no;
  }));
  $$('form.q input').forEach(i => i.addEventListener('change', () => { $('.fb', i.form).textContent = ''; }));

  /* Chapter 3 pH slider */
  const stops = [[8, '#1A1A4A', '#1E2870', 'Blue-indigo'], [7.5, '#1A1C4E', '#202C7E', 'Deep indigo'], [7, '#1A1E52', '#22308C', 'Indigo'], [6.5, '#1A2054', '#263596', 'Deep blue'], [6, '#1C2258', '#2A3AA0', 'Blue'], [5.5, '#221E54', '#3A329C', 'Blue-violet'], [5, '#261A50', '#4A2A96', 'Violet'], [4.5, '#2A1646', '#622388', 'Violet-purple'], [4, '#2E123C', '#7A1C78', 'Purple'], [3.5, '#320E30', '#901564', 'Rose-purple'], [3, '#340A26', '#A50E50', 'Rose-magenta']];
  const slider = bySel('ph-slider'), ph = bySel('ph');
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => 'rgb(' + rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * t)).join(',') + ')';
  function setPh() {
    const v = 8 - slider.value / 10, pos = (8 - v) / 0.5, i = Math.min(Math.floor(pos + 1e-9), 9), t = pos - i;
    const a = stops[i], b = stops[i + 1], name = t < 0.5 ? a[3] : b[3];
    ph.style.setProperty('--bg', mix(a[1], b[1], t));
    bySel('liquidRect').setAttribute('fill', mix(a[2], b[2], t));
    bySel('ph-num').textContent = v.toFixed(1); bySel('ph-name').textContent = name;
    slider.setAttribute('aria-valuetext', 'pH ' + v.toFixed(1) + ', ' + name.toLowerCase());
    const acid = (8 - v) / 5;
    bySel('garnish').setAttribute('opacity', Math.min(1, acid * 2).toFixed(2));
    $$('[id^=bub]', ph).forEach(c => c.setAttribute('fill', 'rgba(255,255,255,' + (0.06 + acid * 0.18).toFixed(2) + ')'));
  }
  slider.addEventListener('input', setPh); setPh();

  /* Chapter 4 production steps (tabs) */
  const tabs = $$('.flow-tabs [role=tab]');
  function pickTab(i, focus) {
    tabs.forEach((t, k) => { const on = k === i; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; bySel(t.getAttribute('aria-controls')).hidden = !on; });
    if (focus) tabs[i].focus();
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => pickTab(i));
    t.addEventListener('keydown', e => {
      const n = tabs.length, to = { ArrowRight: (i + 1) % n, ArrowDown: (i + 1) % n, ArrowLeft: (i + n - 1) % n, ArrowUp: (i + n - 1) % n, Home: 0, End: n - 1 }[e.key];
      if (to !== undefined) { e.preventDefault(); pickTab(to, true); }
    });
  });

  /* Chapter 4 design-your-own gin */
  const form = bySel('design-form'), out = bySel('design-out'), count = bySel('bot-count'), err = bySel('design-err');
  const matches = JSON.parse(bySel('matches').textContent);
  const boxes = $$('input[name=bot]', form);
  function counts() {
    const n = boxes.filter(b => b.checked).length;
    count.textContent = n + ' of 5 selected (choose 3–5)';
    boxes.forEach(b => { b.disabled = n >= 5 && !b.checked; });
  }
  boxes.forEach(b => b.addEventListener('change', counts));
  /* What the chosen method does to the chosen botanicals. The wording sits with the style matches, so the PDF prints the same lines */
  function method(name, bots) {
    const m = matches.method[name], soft = bots.filter(b => ['Cucumber', 'Rose Petal', 'Green Tea', 'Sansho Pepper'].includes(b)).map(b => b.toLowerCase());
    const x = soft.length > 1 ? soft.slice(0, -1).join(', ') + ' and ' + soft[soft.length - 1] : soft[0];
    return m.all + ' ' + (soft.length ? m.delicate.replace('{x}', x).replace('so it should', soft.length > 1 ? 'so they should' : 'so it should') : m.robust);
  }
  function add(tag, text, parent, cls) { const el = document.createElement(tag); el.textContent = text; if (cls) el.className = cls; parent.append(el); return el; }
  form.addEventListener('submit', e => {
    e.preventDefault();
    const base = $('input[name=base]:checked', form), how = $('input[name=method]:checked', form), chosen = boxes.filter(b => b.checked), name = bySel('gin-name').value.trim();
    const fail = (msg, el) => { err.textContent = ''; requestAnimationFrame(() => { err.textContent = msg; }); el.focus(); };
    if (!base) return fail('Choose a base spirit first.', $('input[name=base]', form));
    if (chosen.length < 3) return fail('Choose at least 3 botanicals.', boxes[0]);
    if (!how) return fail('Choose a method.', $('input[name=method]', form));
    if (name.length < 2) return fail('Give your gin a name.', bySel('gin-name'));
    err.textContent = '';
    const w = { london: 0, contemporary: 0, oldtom: 0, japanese: 0 };
    chosen.forEach(b => { w[b.dataset.w] += 1; });
    const style = Object.entries(w).sort((a, b) => b[1] - a[1])[0][0];
    const m = matches[base.value.toLowerCase()][style], bots = chosen.map(b => b.value);
    out.textContent = '';
    add('p', 'Your gin', out, 'label'); add('h3', name, out);
    add('p', (/^[aeiou]/i.test(m.style) ? 'An ' : 'A ') + m.style + ' expression', out, 'lead');
    [['Base spirit', base.value], ['Botanicals', 'Juniper, ' + bots.join(', ')], ['Method', how.value], ['Style match', m.style + '. ' + m.reason], ['Similar to', m.brand], ['What your method does to it', method(how.value, bots)], ['What this means for you', 'Next time a client describes what they’re looking for, think about which base, botanicals and method point in that direction — and you’ll have a recommendation ready.']]
      .forEach(([h, t]) => { add('h4', h, out); add('p', t, out); });
    add('p', 'Take a screenshot of your gin to keep it — or start again below.', out, 'src');
    const again = add('button', 'Start again', out, 'btn'); again.type = 'button';
    again.addEventListener('click', () => { form.reset(); counts(); out.hidden = true; bySel('design').scrollIntoView(); $('input[name=base]', form).focus({ preventScroll: true }); });
    out.hidden = false; out.scrollIntoView({ block: 'start' }); out.focus({ preventScroll: true });
  });

  /* Chapter 5 What would you recommend? */
  const pour = bySel('pour'), clients = $$('.client', pour), pdone = $('.pdone', pour);
  function goClient(i) {
    clients.forEach((c, k) => { c.hidden = k !== i; }); pdone.hidden = i < clients.length;
    const t = i < clients.length ? clients[i] : pdone; $('h3', t).focus({ preventScroll: true }); t.scrollIntoView({ block: 'start' });
  }
  function clearPour(c) { $('.res', c).textContent = ''; $('.tell', c).hidden = true; $('.next', c).hidden = true; }
  clients.forEach((c, i) => {
    c.addEventListener('submit', e => {
      e.preventDefault();
      const res = $('.res', c), picks = ['style', 'serve'].map(n => $('input[name=' + n + i + ']:checked', c));
      res.textContent = '';
      const missing = picks.findIndex(x => !x);
      if (missing > -1) {
        add('p', missing ? 'Choose a serve first.' : 'Choose a gin style first.', res, 'fb mid');
        $('input[name=' + ['style', 'serve'][missing] + i + ']', c).focus(); return;
      }
      picks.forEach(x => {
        const ok = x.dataset.ok === '1', box = add('p', '', res, 'fb' + (ok ? '' : ' bad'));
        add('b', x.parentNode.textContent.trim() + (ok ? ' fits. ' : ' isn’t the best match. '), box); box.append(x.dataset.fb);
      });
      const all = picks.every(x => x.dataset.ok === '1');
      if (!all) add('p', 'Change your choice and check again, or move on.', res, 'src');
      $('.tell', c).hidden = !all; $('.next', c).hidden = false;
    });
    c.addEventListener('change', () => { $('.res', c).textContent = ''; $('.tell', c).hidden = true; });
    $('.next', c).addEventListener('click', () => goClient(i + 1));
  });
  $('.again', pdone).addEventListener('click', () => { clients.forEach(c => { c.reset(); clearPour(c); }); goClient(0); });

  /* Chapter 5 client scenarios */
  const step = bySel('stepper'), scens = $$('.scen', step), done = $('.done', step);
  function go(i) {
    scens.forEach((s, k) => { s.hidden = k !== i; }); done.hidden = i < scens.length;
    const t = i < scens.length ? scens[i] : done; $('h3', t).focus({ preventScroll: true }); t.scrollIntoView({ block: 'start' });
  }
  scens.forEach((s, i) => {
    const cs = $$('.choice', s), fb = $('.fb', s);
    cs.forEach(c => c.addEventListener('click', () => {
      if (c.getAttribute('aria-disabled') === 'true') return;
      cs.forEach(x => x.setAttribute('aria-disabled', 'true')); c.classList.add('picked'); c.setAttribute('aria-pressed', 'true');
      fb.className = 'fb' + ({ off: ' bad', close: ' mid' }[c.dataset.t] || ''); fb.textContent = c.dataset.fb;
      $('.move', s).hidden = false;
    }));
    $('.next', s).addEventListener('click', () => go(i + 1));
  });
  $('.again', step).addEventListener('click', () => {
    scens.forEach(s => { $$('.choice', s).forEach(c => { c.removeAttribute('aria-disabled'); c.removeAttribute('aria-pressed'); c.classList.remove('picked'); }); $('.fb', s).textContent = ''; $('.move', s).hidden = true; });
    go(0);
  });

  /* Opens each chapter as it was left; the title page still comes first, with the way back on it */
  views.forEach(v => {
    const at = mem.at[v.dataset.n];
    if (at) { v.dataset.at = at; $$('.chunk', v).slice(0, at + 1).forEach(c => c.classList.add('on')); }
  });
  const last = views.find(v => mem.last && v.dataset.n === String(mem.last));
  if (last) place(last, +last.dataset.at || 0);
  marks();
  show(false);
}());
