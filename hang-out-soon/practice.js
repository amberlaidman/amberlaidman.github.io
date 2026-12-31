/* From We Should Hang Out Soon, by Amber Laidman. © 2026. https://amberlaidman.com/ */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)], by = id => document.getElementById(id);

  /* What a person selects or writes stays in this browser, apart from the saved place and the notes */
  const KEY = 'hang-out-soon-mine';
  let mine = {}, keeps = true;
  try { const x = JSON.parse(localStorage.getItem(KEY) || '{}'); if (x && typeof x === 'object' && !Array.isArray(x)) mine = x; } catch (err) { /* storage is off */ }
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(mine)); keeps = true; } catch (err) { keeps = false; } };
  const changed = () => document.dispatchEvent(new Event('change'));
  const grow = t => { if (!t.offsetParent) return; t.style.height = 'auto'; t.style.height = t.scrollHeight + 4 + 'px'; };
  const land = el => { el.tabIndex = -1; el.focus({ preventScroll: true }); const y = el.getBoundingClientRect().top; if (y < 80 || y > innerHeight * .7) { el.style.scrollMarginTop = '90px'; el.scrollIntoView({ block: 'start' }); } };
  $$('[data-keep]').forEach(t => {
    t.value = typeof mine[t.dataset.keep] === 'string' ? mine[t.dataset.keep] : '';
    t.addEventListener('input', () => { if (t.value.trim()) mine[t.dataset.keep] = t.value; else delete mine[t.dataset.keep]; keep(); grow(t); told(); });
    t.addEventListener('focus', () => grow(t));
    /* A short line under the box says the words are kept, once typing pauses */
    const s = document.createElement('p'); s.className = 'kept'; s.setAttribute('role', 'status'); t.after(s); let wait = 0;
    const told = () => { clearTimeout(wait); s.textContent = ''; wait = setTimeout(() => { s.textContent = !keeps ? 'This browser can’t save what you write, so copy it before you leave.' : t.value.trim() ? 'Saved on this device' : ''; }, 900); };
    t.addEventListener('wipe', () => { clearTimeout(wait); s.textContent = ''; });
  });
  async function copy(text, say) {
    let ok = false;
    try { await navigator.clipboard.writeText(text); ok = true; } catch (err) {
      const a = document.createElement('textarea'); a.value = text; a.style.cssText = 'position:fixed;opacity:0'; document.body.append(a); a.select(); try { ok = document.execCommand('copy'); } catch (e2) { ok = false; } a.remove();
    }
    say.textContent = ok ? 'Copied. Paste it anywhere you like.' : 'This browser wouldn’t copy it. Select the words and copy them with your device’s copy command.';
  }

  /* Tabs: arrow keys move between them */
  $$('[data-tabs]').forEach(box => {
    const tabs = $$('[role=tab]', box);
    const pick = (t, focus) => { tabs.forEach(x => { const on = x === t; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; by(x.getAttribute('aria-controls')).hidden = !on; }); if (focus) t.focus(); };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => pick(t));
      t.addEventListener('keydown', e => { const to = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: tabs.length - 1 }[e.key]; if (to === undefined) return; e.preventDefault(); pick(tabs[(to + tabs.length) % tabs.length], true); });
    });
  });

  /* Which one do you lean toward? One question at a time. The answers aren't kept, only the type, so Chapter 6 can come back to it */
  const pf = by('persona-f'), qs = $$('.pq', pf), out = by('persona-out'), psay = by('persona-say'); let at = 0;
  const ask = (i, focus) => {
    at = i; qs.forEach((q, k) => { q.hidden = k !== i; }); by('persona-back').hidden = !i; psay.textContent = '';
    by('persona-next').textContent = i === qs.length - 1 ? 'Show my type' : 'Next'; if (focus) land($('legend', qs[i]));
  };
  const was = by('persona-was');
  function type(n, focus) {
    pf.hidden = true; out.hidden = false; $$('.presult', out).forEach(r => { r.hidden = +r.dataset.p !== n; });
    if (focus) land($('.presult[data-p="' + n + '"] h3', out));
  }
  const back = () => { const on = mine.type >= 0; was.hidden = !on; if (on) $('p', was).innerHTML = 'In Chapter 1, you leaned toward <b></b>.', $('b', was).textContent = $('.presult[data-p="' + mine.type + '"] h3', out).textContent; };
  by('persona-back').addEventListener('click', () => ask(at - 1, true));
  $$('input', pf).forEach(i => i.addEventListener('change', () => { psay.textContent = ''; }));
  pf.addEventListener('submit', e => {
    e.preventDefault(); if (!$(':checked', qs[at])) { psay.textContent = 'Select an answer first.'; return; }
    if (at < qs.length - 1) return ask(at + 1, true);
    const n = [0, 0, 0]; $$(':checked', pf).forEach(i => { n[+i.value]++; });
    mine.type = n.indexOf(Math.max(...n)); keep(); back(); type(mine.type, true); changed();
  });
  by('persona-again').addEventListener('click', () => { pf.reset(); delete mine.type; keep(); back(); out.hidden = true; pf.hidden = false; ask(0, true); changed(); });
  ask(0); if (mine.type >= 0 && mine.type < 3) type(mine.type); else delete mine.type; back();

  /* Before you scroll */
  $$('[data-done]').forEach(b => b.addEventListener('click', () => { const s = $('.done-say', b.closest('.keep')); s.textContent = s.dataset.say; }));
  $$('[data-copy]').forEach(b => b.addEventListener('click', () => { const t = by(b.dataset.copy), s = $('.done-say', b.closest('.keep')); if (!t.value.trim()) { s.textContent = 'Write something first, and then you can copy it.'; return; } copy(t.value.trim(), s); }));

  /* What a person wrote in Chapter 3 comes back beside the plan in Chapter 5 */
  const gap = by('g-text'), gb = by('gap-back');
  const again = () => { const v = gap.value.trim(); gb.hidden = !v; $('blockquote', gb).textContent = v; };
  gap.addEventListener('input', again); again();

  /* Make It Real: the if-then plan */
  const plan = by('plan'), pi = by('p-if'), pw = by('p-will'), says = by('plan-say'), locked = by('locked'), box = $('.pl-in', plan);
  const trim = (v, w) => v.trim().replace(w, '').replace(/[.,\s]+$/, '');
  const line = () => 'If ' + trim(pi.value, /^if\s+/i) + ', I will ' + trim(pw.value, /^i(?:['’]ll| will)\s+/i) + '.';
  function lock(on, focus) { box.hidden = on; locked.hidden = !on; by('copy-say').textContent = ''; if (on) { by('plan-text').textContent = line(); if (focus) land($('h2', locked)); } else if (focus) { grow(pi); grow(pw); pi.focus(); } }
  plan.addEventListener('submit', e => {
    e.preventDefault();
    const miss = [pi, pw].find(t => !t.value.trim()); [pi, pw].forEach(t => t.toggleAttribute('aria-invalid', !t.value.trim()));
    if (miss) { says.textContent = 'Fill in both fields to lock in your plan.'; miss.focus(); return; }
    says.textContent = ''; mine.locked = 1; keep(); lock(true, true); changed();
  });
  [pi, pw].forEach(t => t.addEventListener('input', () => { t.removeAttribute('aria-invalid'); says.textContent = ''; }));
  by('plan-over').addEventListener('click', () => { [pi, pw].forEach(t => { t.value = ''; delete mine[t.dataset.keep]; t.dispatchEvent(new Event('wipe')); t.removeAttribute('aria-invalid'); grow(t); }); keep(); says.textContent = 'Your plan is cleared.'; pi.focus(); changed(); });
  by('plan-edit').addEventListener('click', () => { delete mine.locked; keep(); lock(false, true); });
  by('plan-copy').addEventListener('click', () => copy(by('plan-text').textContent, by('copy-say')));
  if (mine.locked && pi.value.trim() && pw.value.trim()) lock(true);

  /* One last honest check-in */
  const sf = by('sliders'), sl = $$('input', sf), rs = $$('.slr', sf);
  const words = i => { const v = +i.value, e = $$('.ends span', i.closest('.sl')).map(x => x.textContent); i.setAttribute('aria-valuetext', v + ' of 5' + (v === 1 ? ', ' + e[0] : v === 5 ? ', ' + e[1] : '')); i.style.setProperty('--v', (v - 1) / 4); };
  const mirror = focus => { const m = sl.reduce((n, i) => n + +i.value, 0) / sl.length, k = m >= 4 ? 0 : m >= 2.5 ? 1 : 2; rs.forEach((r, i) => { r.hidden = i !== k; }); if (focus) land($('h3', rs[k])); };
  sl.forEach(i => i.addEventListener('input', () => { words(i); rs.forEach(r => { r.hidden = true; }); }));
  sf.addEventListener('submit', e => { e.preventDefault(); mine.sl = sl.map(i => +i.value); keep(); mirror(true); changed(); });
  by('sl-over').addEventListener('click', () => { delete mine.sl; keep(); sl.forEach(i => { i.value = 3; words(i); }); rs.forEach(r => { r.hidden = true; }); sl[0].focus(); changed(); });
  if (Array.isArray(mine.sl) && mine.sl.length === 3) { sl.forEach((i, k) => { i.value = mine.sl[k]; }); mirror(); }
  sl.forEach(words);
}());
