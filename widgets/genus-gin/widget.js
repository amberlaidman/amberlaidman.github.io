/* From The Genus Gin, by Amber Laidman. https://amberlaidman.com/genus-gin/ */
/* Made from the course's own script by widgets.py, so change the course and run that again */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const bySel = id => document.getElementById(id);
  /* Inside the case study: if the start of something new is off the screen or under the site's top bar, the page moves just enough to show it */
  const inSight = el => {
    const f = window.frameElement; if (!f) return;
    const nav = parent.document.querySelector('.site-nav'), bar = (nav ? Math.max(0, nav.getBoundingClientRect().bottom) : 0) + 8, r = el.getBoundingClientRect(), y = f.getBoundingClientRect().top + r.top;
    if (y < bar || y + r.height > parent.innerHeight) parent.scrollBy({ top: y - bar, behavior: 'instant' });
  };
  const top = el => { window.scrollTo({ top: Math.max(0, el.getBoundingClientRect().top + window.scrollY - 16), behavior: 'instant' }); inSight(el.querySelector('.label, h3') || el); };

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
  $$('[data-dialog]').forEach(b => b.addEventListener('click', () => inSight($('.dlg-top', bySel(b.dataset.dialog)))));

  if ($('#reflection')) {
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
  }

  if ($('#ph')) {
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
  }

  if ($('#design')) {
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
    again.addEventListener('click', () => { form.reset(); counts(); out.hidden = true; top(bySel('design')); $('input[name=base]', form).focus({ preventScroll: true }); });
    out.hidden = false; top(out); out.focus({ preventScroll: true });
  });
  }

  if ($('#stepper')) {
  /* Chapter 5 client scenarios */
  const step = bySel('stepper'), scens = $$('.scen', step), done = $('.done', step);
  function go(i) {
    scens.forEach((s, k) => { s.hidden = k !== i; }); done.hidden = i < scens.length;
    const t = i < scens.length ? scens[i] : done; $('h3', t).focus({ preventScroll: true }); top(t);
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
  }
}());
