(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const bySel = id => document.getElementById(id);

  /* Chapters: one on screen at a time, addressed by the link's hash */
  const views = $$('.view');
  const menuBtn = bySel('menu-btn'), menuList = bySel('menu-list'), menuLabel = bySel('menu-label');
  const courseTitle = document.title;
  function closeMenu() { menuList.hidden = true; menuBtn.setAttribute('aria-expanded', 'false'); }
  function show(focus) {
    const [, id, part] = location.hash.match(/^#(start|chapter-\d)(?:-(\d+))?$/) || [];
    const target = views.find(v => v.id === id) || views[0];
    const parts = $$('.part', target), at = Math.min(Math.max((+part || 1) - 1, 0), Math.max(parts.length - 1, 0));
    parts.forEach((p, i) => p.classList.toggle('on', i === at));
    target.classList.toggle('inner', at > 0);
    $$('.parts a', target).forEach((a, i) => { if (i === at) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current'); });
    if (parts.length) $('.pnow', target).textContent = 'Part ' + (at + 1) + ' of ' + parts.length + ': ' + parts[at].dataset.name;
    $$('dialog[open]').forEach(d => d.close());
    views.forEach(v => v.classList.toggle('on', v === target));
    const n = target.dataset.n;
    menuLabel.textContent = n ? 'Chapter ' + n + ' of 6' : 'Chapters';
    const partName = at ? parts[at].dataset.name + ', ' : '';
    document.title = n ? partName + 'Chapter ' + n + ': ' + target.dataset.title + ' — The Genus Gin' : courseTitle;
    $$('a', menuList).forEach(a => {
      if (a.hash === '#' + target.id) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    closeMenu();
    if (n) {
      const go = bySel('resume');
      go.href = '#' + target.id + (at ? '-' + (at + 1) : ''); go.hidden = false; bySel('begin').hidden = true;
      go.textContent = 'Return to Chapter ' + n + (at ? ', ' + parts[at].dataset.name : '');
    }
    if (n === '6') recall();
    if (focus) { window.scrollTo(0, 0); (at ? $('h2', parts[at]) : $('h1', target)).focus({ preventScroll: true }); }
  }
  window.addEventListener('hashchange', () => { if (location.hash !== '#main') show(true); });
  menuBtn.addEventListener('click', () => {
    const open = menuList.hidden;
    menuList.hidden = !open; menuBtn.setAttribute('aria-expanded', String(open));
  });
  $('.skip').addEventListener('click', e => { e.preventDefault(); ($('.view.inner.on .part.on h2') || $('.view.on h1')).focus(); });
  menuList.addEventListener('click', e => { const a = e.target.closest('a'); if (a && a.hash === location.hash) show(true); });
  document.addEventListener('click', e => { if (!e.target.closest('.menu')) closeMenu(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !menuList.hidden) { closeMenu(); menuBtn.focus(); } });
  $('.menu').addEventListener('focusout', e => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) closeMenu(); });

  /* Continue blocks open the next section in place. Nothing has to be finished first, and opened sections stay open until the page is reloaded */
  $$('.chunk').forEach((c, i, all) => {
    const bar = $('.cont', c);
    if (!bar) return;
    const open = list => {
      list.forEach(x => x.classList.add('on'));
      const h = $('h2, p', all[i + 1]);
      h.tabIndex = -1; h.focus({ preventScroll: true }); all[i + 1].scrollIntoView({ block: 'start' });
    };
    $('[data-cont]', bar).addEventListener('click', () => open([all[i + 1]]));
    $('[data-all]', bar).addEventListener('click', () => open(all));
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
  $$('dialog').forEach(d => {
    $('.close', d).addEventListener('click', () => d.close());
    d.addEventListener('click', e => { if (e.target === d) d.close(); });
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
  const stops = [[8, '#1A1A4A', '#1E2870', 'Blue-indigo'], [7.5, '#1C1A4E', '#253088', 'Deep indigo'], [7, '#201848', '#2E2880', 'Indigo'], [6.5, '#241640', '#3A2478', 'Indigo-violet'], [6, '#261445', '#441E78', 'Violet'], [5.5, '#281240', '#541870', 'Deep violet'], [5, '#2A1038', '#641460', 'Violet-purple'], [4.5, '#2C0E34', '#741050', 'Purple-rose'], [4, '#2E0C30', '#820E44', 'Rose-purple'], [3.5, '#300A28', '#900C38', 'Deep rose'], [3, '#320820', '#9A0A2E', 'Rose-magenta']];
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
  function method(bots) {
    const delicate = bots.filter(b => ['Cucumber', 'Rose Petal', 'Green Tea', 'Sansho Pepper'].includes(b));
    if (delicate.length >= 2) return ['Vapor Infusion', 'Your delicate botanicals — ' + delicate.join(' and ') + ' — would benefit from vapor infusion. Direct immersion in hot spirit would overwhelm them. Passing vapor through a basket extracts their character more gently and cleanly.'];
    if (bots.includes('Licorice Root')) return ['Pot Still Distillation', 'Licorice root and sweeter botanicals extract beautifully in a pot still, where the slower distillation draws out their full character. A pot still also suits the richer, more rounded style your choices point toward.'];
    return ['Pot Still Distillation', 'Your botanical selection — classic, aromatic, and well-structured — is well suited to pot still distillation. The slower process extracts the full depth of each botanical, producing the layered complexity your recipe is designed for.'];
  }
  function add(tag, text, parent, cls) { const el = document.createElement(tag); el.textContent = text; if (cls) el.className = cls; parent.append(el); return el; }
  form.addEventListener('submit', e => {
    e.preventDefault();
    const base = $('input[name=base]:checked', form), chosen = boxes.filter(b => b.checked), name = bySel('gin-name').value.trim();
    const fail = (msg, el) => { err.textContent = ''; requestAnimationFrame(() => { err.textContent = msg; }); el.focus(); };
    if (!base) return fail('Choose a base spirit first.', $('input[name=base]', form));
    if (chosen.length < 3) return fail('Choose at least 3 botanicals.', boxes[0]);
    if (name.length < 2) return fail('Give your gin a name.', bySel('gin-name'));
    err.textContent = '';
    const w = { london: 0, contemporary: 0, oldtom: 0, japanese: 0 };
    chosen.forEach(b => { w[b.dataset.w] += 1; });
    const style = Object.entries(w).sort((a, b) => b[1] - a[1])[0][0];
    const m = matches[base.value.toLowerCase()][style], bots = chosen.map(b => b.value), pm = method(bots);
    out.textContent = '';
    add('p', 'Your gin', out, 'label'); add('h3', name, out);
    add('p', (/^[aeiou]/i.test(m.style) ? 'An ' : 'A ') + m.style + ' expression', out, 'lead');
    [['Base spirit', base.value], ['Botanicals', 'Juniper, ' + bots.join(', ')], ['Style match', m.style + '. ' + m.reason], ['Similar to', m.brand], ['Most likely production method', pm[0] + '. ' + pm[1]], ['What this means for you', 'Next time a client describes what they’re looking for, think about which base and botanicals point in that direction — and you’ll have a recommendation ready.']]
      .forEach(([h, t]) => { add('h4', h, out); add('p', t, out); });
    add('p', 'Take a screenshot of your gin to keep it — or start again below.', out, 'src');
    const again = add('button', 'Start again', out, 'btn'); again.type = 'button';
    again.addEventListener('click', () => { form.reset(); counts(); out.hidden = true; bySel('design').scrollIntoView(); $('input[name=base]', form).focus({ preventScroll: true }); });
    out.hidden = false; out.scrollIntoView({ block: 'start' }); out.focus({ preventScroll: true });
  });

  /* Chapter 5 What would you pour? */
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

  $$('.part h2:first-of-type').forEach(h => { h.tabIndex = -1; });
  show(false);
}());
