/* From Mindfulness & Stress Management in the Workplace, by Amber Laidman. https://amberlaidman.com/mindfulness/ */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)], by = id => document.getElementById(id);
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  /* What a learner selects or writes stays in this browser, apart from the saved place and the notes */
  const KEY = 'mindfulness-work-mine';
  let mine = {}, keeps = true;
  try { const x = JSON.parse(localStorage.getItem(KEY) || '{}'); if (x && typeof x === 'object' && !Array.isArray(x)) mine = x; } catch (err) { /* storage is off */ }
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(mine)); keeps = true; } catch (err) { keeps = false; } };
  const grow = t => { if (!t.offsetParent) return; t.style.height = 'auto'; t.style.height = t.scrollHeight + 4 + 'px'; };
  $$('[data-keep]').forEach(t => {
    t.value = typeof mine[t.dataset.keep] === 'string' ? mine[t.dataset.keep] : '';
    t.addEventListener('input', () => { if (t.value.trim()) mine[t.dataset.keep] = t.value; else delete mine[t.dataset.keep]; keep(); grow(t); told(); });
    t.addEventListener('focus', () => grow(t));
    /* A short line under the box says the words are kept, once typing pauses */
    const s = document.createElement('p'); s.className = 'kept'; s.setAttribute('role', 'status'); t.after(s); let wait = 0;
    const told = () => { clearTimeout(wait); s.textContent = ''; wait = setTimeout(() => { s.textContent = !keeps ? 'This browser can’t save what you write, so copy it before you leave.' : t.value.trim() ? 'Saved on this device' : ''; }, 900); };
    t.addEventListener('wipe', () => { clearTimeout(wait); s.textContent = ''; });
  });

  /* Tabs: arrow keys move between them */
  $$('[data-tabs]').forEach(box => {
    const tabs = $$('[role=tab]', box);
    const pick = (t, focus) => { tabs.forEach(x => { const on = x === t; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; by(x.getAttribute('aria-controls')).hidden = !on; }); if (focus) t.focus(); };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => pick(t));
      t.addEventListener('keydown', e => { const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key]; if (to === undefined) return; e.preventDefault(); pick(tabs[(to + tabs.length) % tabs.length], true); });
    });
  });

  /* Videos load only when someone selects play, so YouTube isn't contacted before that */
  const preview = !!$('meta[name="claude:search"]');
  if (preview) $$('.video[data-video] .vcap').forEach(c => { const n = document.createElement('p'); n.append('Claude’s private preview blocks video players, so here you can only '); const a = document.createElement('a'); a.href = 'https://www.youtube.com/watch?v=' + c.closest('.video').dataset.video; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'open it on YouTube (new tab)'; n.append(a, '. On the course page it plays right here.'); c.append(n); });
  $$('.video[data-video]').forEach(v => $('.vplay', v).addEventListener('click', e => {
    const id = v.dataset.video;
    if (preview) { $('.vcap a', v).click(); return; }
    const f = document.createElement('iframe');
    f.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0'; f.title = $('h3', v).textContent; f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true; f.referrerPolicy = 'strict-origin-when-cross-origin';
    e.currentTarget.replaceWith(f); v.classList.add('on'); f.focus();
  }));

  /* Our own videos play in place, one at a time, and stop when their section is closed */
  $$('.film').forEach(f => {
    const v = $('video', f), b = $('.vplay', f), say = $('.vsay', f); let again = true; v.controls = false;
    const fail = () => { say.textContent = 'The video couldn’t load. Select play to try again, or read the transcript.'; b.hidden = false; v.controls = false; f.classList.remove('on'); };
    const go = () => { const p = v.play(); if (p) p.catch(e => { if (e.name === 'AbortError') return; if (again) { again = false; v.load(); go(); } else fail(); }); };
    b.addEventListener('click', () => { say.textContent = ''; if (v.error) v.load(); again = true; b.hidden = true; v.controls = true; f.classList.add('on'); v.focus({ preventScroll: true }); go(); });
    v.addEventListener('play', () => { b.hidden = true; f.classList.add('on'); $$('.film video, .audio audio').forEach(o => { if (o !== v) o.pause(); }); });
    new ResizeObserver(() => { if (!v.offsetWidth && !v.paused) v.pause(); }).observe(v);
  });

  /* One step at a time, in any order */
  $$('[data-steps]').forEach(box => {
    const all = $$('.step', box), prev = $('.prev', box), next = $('.next', box), n = $('.count', box); let at = 0;
    const go = (i, focus) => {
      at = i; all.forEach((s, k) => s.classList.toggle('on', k === i)); prev.disabled = !i; next.disabled = i === all.length - 1;
      n.textContent = box.dataset.word + ' ' + (i + 1) + ' of ' + all.length; $$('textarea', all[i]).forEach(grow);
      if (!focus) return;
      const h = $('h3', all[i]); h.tabIndex = -1; h.focus({ preventScroll: true }); if (box.getBoundingClientRect().top < 60) box.scrollIntoView({ block: 'start' });
    };
    prev.addEventListener('click', () => go(at - 1, true)); next.addEventListener('click', () => go(at + 1, true)); go(0);
  });

  /* The stress check-in: no score. It lists what came up often, here and again beside the action plan */
  const form = by('checkin'), out = by('check-out'), lines = $$('.t', form).map(x => x.textContent);
  if (!mine.check || typeof mine.check !== 'object') mine.check = {};
  const stood = () => lines.filter((_, i) => mine.check[i] >= 3);
  const fill = (ul, xs) => { ul.textContent = ''; xs.forEach(x => { const li = document.createElement('li'); li.textContent = x; ul.append(li); }); };
  function shown() {
    const xs = stood(), any = Object.keys(mine.check).length > 0;
    by('stood').hidden = !xs.length; by('none-stood').hidden = !!xs.length || !any; fill($('.stood'), xs);
    by('from').hidden = !xs.length; fill($('ul', by('from')), xs);
  }
  const boxes = $$('input', form);
  boxes.forEach(b => {
    const i = b.name.slice(1); b.checked = mine.check[i] === +b.value;
    b.addEventListener('change', () => { mine.check[i] = +b.value; keep(); by('check-say').textContent = ''; shown(); });
  });
  form.addEventListener('submit', e => {
    e.preventDefault();
    if (!Object.keys(mine.check).length) { by('check-say').textContent = 'Select an answer for at least one statement to see what stood out.'; return; }
    shown(); out.hidden = false; $('h3', out).focus({ preventScroll: true }); out.scrollIntoView({ block: 'start' });
  });
  by('check-clear').addEventListener('click', () => { mine.check = {}; keep(); boxes.forEach(b => { b.checked = false; }); out.hidden = true; shown(); by('check-say').textContent = 'Your answers are clear.'; });
  shown();

  /* The breathing flower: three seconds to settle, then four rounds */
  {
    const art = by('b-art'), stage = by('b-stage'), start = by('b-start'), gentle = by('b-gentle'), kinds = gentle.closest('fieldset'), only = by('b-words'), end = by('b-end');
    const petal = 'M0 0C-30 -34 -34 -92 0 -132C34 -92 30 -34 0 0Z', veins = 'M0 -14V-116M-4 -40Q-14 -62 -11 -92M4 -40Q14 -62 11 -92';
    const ring = (n, off, cls, fill, line) => Array.from({ length: n }, (_, i) => `<g class="${cls}" data-a="${off + i * 360 / n}"><path d="${petal}" fill="${fill}" stroke="${line}" stroke-width="1.6"/><path d="${veins}" fill="none" stroke="${line}" stroke-width="1.1" stroke-linecap="round"/></g>`).join('');
    const leaf = (x, y, r) => `<g transform="translate(${x} ${y}) rotate(${r})" fill="none" stroke="#8fb9a9" stroke-width="1.4" stroke-linecap="round"><path d="M0 0Q6 -50 0 -104"/>${[16, 34, 52, 70, 88].map(d => `<path d="M2 -${d}q18 -5 24 -22q-20 2 -24 22M2 -${d}q-18 -5 -24 -22q20 2 24 22" fill="#33695a"/>`).join('')}</g>`;
    art.innerHTML = `${leaf(28, 334, 14)}${leaf(80, 342, 30)}${leaf(372, 334, -14)}${leaf(320, 342, -30)}<g transform="translate(200 166)">${ring(10, 18, 'p3', '#4d8574', '#a9cfc0')}${ring(8, 0, 'p2', '#a9cbd6', '#3b6a7a')}${ring(6, 30, 'p1', '#f3f6f1', '#5b8b9c')}<circle r="17" fill="#e6b95c" stroke="#8d6414" stroke-width="1.6"/>${Array.from({ length: 10 }, (_, i) => `<circle r="2.2" cx="${(10 * Math.cos(i * .628)).toFixed(1)}" cy="${(10 * Math.sin(i * .628)).toFixed(1)}" fill="#8d6414"/>`).join('')}</g>`;
    const parts = [['p1', .3, .62, 0], ['p2', .32, .86, 10], ['p3', .34, 1.08, -8]].map(([c, a, b, tw]) => [$$('.' + c, art), a, b, tw]);
    const draw = p => parts.forEach(([gs, a, b, tw]) => gs.forEach(g => { const s = a + (b - a) * p; g.setAttribute('transform', `rotate(${+g.dataset.a + tw * (1 - p) * 2}) scale(${(s * (.55 + .45 * p)).toFixed(3)} ${s.toFixed(3)})`); }));
    const set = (w, c, r) => { by('b-word').textContent = w; by('b-count').textContent = c; by('b-round').textContent = r; };
    const name = t => { $('span', start).textContent = t; start.dataset.on = t === 'Stop'; };
    let run = null, last = '';
    const stop = msg => { if (run) cancelAnimationFrame(run.id); run = null; last = ''; name('Start'); kinds.disabled = false; set(msg || 'Ready when you are', '', ''); draw(.6); };
    const tick = now => {
      if (!run) return; let t = (now - run.t0) / 1000;
      if (t < 3) { draw(0); if (last !== 'lead') { last = 'lead'; set('Get comfortable', '', 'Starting in a moment'); by('b-say').textContent = 'Get comfortable. Starting in a moment.'; } }
      else {
        t -= 3; const len = run.ph.reduce((a, x) => a + x[1], 0), r = Math.floor(t / len);
        if (r >= 4) { stop('That was four rounds'); name('Start again'); end.hidden = false; $('h3', end).focus({ preventScroll: true }); end.scrollIntoView({ block: 'nearest' }); return; }
        let u = t - r * len, i = 0; while (u >= run.ph[i][1]) { u -= run.ph[i][1]; i++; }
        const [w, n, a, b] = run.ph[i], c = Math.floor(u) + 1, k = r + '.' + i + '.' + c; draw(a + (b - a) * (.5 - Math.cos(Math.PI * u / n) / 2));
        if (k !== last) { if (c === 1) by('b-say').textContent = `${w} for ${n}`; last = k; set(w, c, `Round ${r + 1} of 4`); }
      }
      run.id = requestAnimationFrame(tick);
    };
    start.addEventListener('click', () => {
      if (run) { stop(); by('b-say').textContent = 'Stopped'; return; }
      end.hidden = true; run = { t0: performance.now(), ph: gentle.checked ? [['Breathe in', 4, 0, 1], ['Breathe out', 6, 1, 0]] : [['Breathe in', 4, 0, 1], ['Hold', 7, 1, 1], ['Breathe out', 8, 1, 0]] };
      name('Stop'); kinds.disabled = true; run.id = requestAnimationFrame(tick); by('breathe').scrollIntoView({ block: 'nearest' });
    });
    const plain = () => stage.classList.toggle('words', only.checked);
    only.addEventListener('change', plain); if (calm.matches) only.checked = true; plain(); draw(.6);
    const off = () => { if (run) stop(); }; document.addEventListener('visibilitychange', () => { if (document.hidden) off(); }); document.addEventListener('lesson', off);
  }

  /* The body scan: one timed step at a time, with a gold light on the outline */
  {
    const STEPS = [['Pay attention to the breath', 'Notice how your breath feels as it enters and exits your body, taking deep breaths to relax.'], ['Direct attention to the body', 'Shift your focus to different body parts, noting any sensations or tensions.'], ['Scan each body part', 'Experience sensations without judgment, acknowledging areas of tightness or relaxation.'], ['Relax & release tension', 'Release tension by imagining your breath relaxing specific areas of your body.'], ['Full body awareness', 'Take a moment to feel your body as a whole, noting any changes in relaxation.'], ['Observe without judgment', 'Observe sensations without criticism.'], ['Return to the breath', 'Conclude by focusing again on your breath, noticing its rhythm and the sensations in your body.']];
    const LEN = [10, 11, 12, 11, 9, 8, 11], END = 6, lights = by('bs-lights'), whole = by('bs-whole'), band = by('bs-band'), prev = by('s-prev'), next = by('s-next'), play = by('s-play'), list = by('s-list'), all = by('s-all');
    const cl = v => Math.max(0, Math.min(1, v)), ease = v => v * v * (3 - 2 * v), span = (t, a, b) => ease(cl((t - a) / (b - a)));
    const spot = (x, y, r) => { const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); c.setAttribute('cx', x); c.setAttribute('cy', y); c.setAttribute('fill', 'url(#bs-g)'); c.dataset.r = r; lights.append(c); return c; };
    const chest = [spot(400, 400, 170)], head = [spot(400, 190, 100)], neck = [spot(320, 335, 95), spot(480, 335, 95)], belly = [spot(400, 570, 125)], hands = [spot(220, 660, 75), spot(580, 660, 75)], knees = [spot(336, 790, 80), spot(464, 790, 80)], feet = [spot(338, 1050, 72), spot(462, 1050, 72)], ALL = [chest, head, neck, belly, hands, knees, feet];
    const lit = (p, v, k = 1) => p.forEach(c => { c.style.opacity = v; c.setAttribute('r', c.dataset.r * k); });
    const paint = (s, t, still) => {
      ALL.forEach(p => lit(p, 0)); whole.style.opacity = 0; band.style.opacity = 0;
      if (s === 0 || s === 6) { const p = still ? 1 : .5 - Math.cos(2 * Math.PI * t / 5) / 2; lit(chest, .45 + .55 * p, .7 + .5 * p); }
      if (s === 1) { const o = [head, neck, hands, belly, knees, feet]; if (still) o.forEach(p => lit(p, .85)); else o.forEach((p, i) => { const a = i * 1.75; lit(p, span(t, a, a + .8) * (1 - span(t, a + 1.75, a + 2.6) * (i < 5 ? 1 : 0))); }); }
      if (s === 2) { band.setAttribute('y', still ? 290 : -150 + 1170 * cl(t / 11)); band.style.opacity = 1; }
      if (s === 3) [neck, belly, knees].forEach((p, i) => { const v = still ? .35 : 1 - .88 * span(t, 1.5 + i * 2.6, 4.3 + i * 2.6); lit(p, v, 1.25 - .25 * v); });
      if (s === 4) whole.style.opacity = .5 * (still ? 1 : span(t, 0, 4));
      if (s === 5) { const v = .6 * (still ? 1 : span(t, .2, 2.5)); [neck, belly, feet].forEach(p => lit(p, v)); }
    };
    let step = 0, at = 0, on = false, last = 0, raf = 0;
    STEPS.forEach(([a, b]) => { const l = document.createElement('li'), k = document.createElement('b'); k.textContent = a + ': '; l.append(k, b); list.append(l); });
    const words = () => {
      const done = step === END && at >= LEN[END]; by('s-n').textContent = `Step ${step + 1} of 7`;
      if (by('s-t').textContent !== STEPS[step][0]) { by('s-t').textContent = STEPS[step][0]; by('s-d').textContent = STEPS[step][1]; }
      prev.disabled = step === 0; next.disabled = step === END; play.dataset.on = on; $('span', play).textContent = on ? 'Pause' : done ? 'Play again' : 'Play';
      [...list.children].forEach((l, i) => { if (i === step) l.setAttribute('aria-current', 'step'); else l.removeAttribute('aria-current'); });
    };
    const tick = now => { if (!on) return; at += Math.min(.1, (now - last) / 1000); last = now; if (at >= LEN[step]) { if (step < END) { step++; at = 0; } else { at = LEN[END]; on = false; } words(); } paint(step, at, !on); if (on) raf = requestAnimationFrame(tick); };
    const go = v => { on = v && !calm.matches; cancelAnimationFrame(raf); if (on) { if (step === END && at >= LEN[END]) step = at = 0; last = performance.now(); raf = requestAnimationFrame(tick); } words(); };
    const jump = n => { const b = document.activeElement; step = n; at = 0; words(); paint(step, 0, !on); if (b === next && next.disabled) prev.focus(); else if (b === prev && prev.disabled) next.focus(); };
    const mode = () => { play.hidden = calm.matches; by('s-still').hidden = !calm.matches; if (calm.matches) { go(false); paint(step, 0, true); } };
    calm.addEventListener('change', mode); play.addEventListener('click', () => go(!on)); prev.addEventListener('click', () => jump(step - 1)); next.addEventListener('click', () => jump(step + 1));
    all.addEventListener('click', () => { const o = list.hidden; list.hidden = !o; all.setAttribute('aria-expanded', o); all.textContent = o ? 'Hide the full list' : 'Read all seven steps'; });
    const off = () => { if (on) go(false); }; document.addEventListener('visibilitychange', () => { if (document.hidden) off(); }); document.addEventListener('lesson', off);
    words(); paint(0, 0, true); mode();
  }

  /* Sorting: drag the card, or select a term. No score */
  {
    const box = by('sort'), cards = $$('template', box), card = by('so-card'), fb = by('so-fb'), next = by('so-next'), end = by('so-end'), bins = $$('.bin', box); let at = 0, done = false;
    const names = bins.map(b => $('button', b).textContent);
    const deal = (i, focus) => {
      at = i; done = false; card.textContent = ''; card.append($('.s', cards[i].content).cloneNode(true)); card.classList.remove('done'); fb.className = 'so-fb'; fb.textContent = ''; next.hidden = true; end.hidden = true;
      by('so-n').textContent = 'Card ' + (i + 1) + ' of ' + cards.length; bins.forEach(b => { $('button', b).disabled = false; }); if (focus) card.focus({ preventScroll: true });
    };
    const put = g => {
      if (done) return; done = true;
      const right = +cards[at].dataset.g, why = $('.w', cards[at].content).cloneNode(true), p = document.createElement('p');
      p.textContent = g === right ? 'This one belongs in ' + names[right] + '.' : 'This one fits better in ' + names[right] + ', so it’s there now.';
      fb.className = 'so-fb fb' + (g === right ? '' : ' mid'); fb.append(p, why); card.classList.add('done');
      const li = document.createElement('li'); li.textContent = $('b', why).textContent.replace(/\.$/, ''); $('ul', bins[right]).append(li);
      bins.forEach(b => { $('button', b).disabled = true; });
      if (at < cards.length - 1) { next.hidden = false; next.focus({ preventScroll: true }); } else { end.hidden = false; $('p', end).focus({ preventScroll: true }); }
    };
    bins.forEach((b, i) => $('button', b).addEventListener('click', () => put(i)));
    next.addEventListener('click', () => { deal(at + 1, true); if (box.getBoundingClientRect().top < 0) box.scrollIntoView({ block: 'start' }); });
    by('so-again').addEventListener('click', () => { $$('li', box).forEach(l => l.remove()); deal(0, true); box.scrollIntoView({ block: 'start' }); });
    let from = null; const under = e => bins.findIndex(b => { const r = b.getBoundingClientRect(); return e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom; });
    const drop = () => { from = null; card.classList.remove('drag'); card.style.transform = ''; bins.forEach(b => b.classList.remove('over')); };
    card.addEventListener('pointerdown', e => { if (done || e.button) return; from = [e.clientX, e.clientY]; card.setPointerCapture(e.pointerId); card.classList.add('drag'); });
    card.addEventListener('pointermove', e => { if (!from) return; card.style.transform = `translate(${e.clientX - from[0]}px,${e.clientY - from[1]}px)`; const k = under(e); bins.forEach((b, i) => b.classList.toggle('over', i === k)); });
    card.addEventListener('pointerup', e => { if (!from) return; const k = under(e); drop(); if (k >= 0) put(k); });
    card.addEventListener('pointercancel', drop);
    deal(0);
  }

  /* The workplace stress journal */
  {
    const T = $$('#journal textarea'), say = by('j-say'), clear = by('j-clear'); let arm = 0;
    const G = $$('#gcheck input'); if (!Array.isArray(mine.gcheck)) mine.gcheck = [];
    G.forEach(b => { b.checked = mine.gcheck.includes(b.value); b.addEventListener('change', () => { mine.gcheck = G.filter(x => x.checked).map(x => x.value); keep(); say.textContent = ''; }); });
    T.forEach(t => t.addEventListener('input', () => { say.textContent = ''; }));
    by('j-copy').addEventListener('click', async () => {
      if (!T.some(t => t.value.trim())) { say.textContent = 'There’s nothing to copy yet.'; return; }
      const text = 'Workplace stress journal\n\n' + T.map(t => t.labels[0].textContent.replace(/^\d/, '') + '\n' + (t.value.trim() || '(blank)')).join('\n\n');
      try { await navigator.clipboard.writeText(text); say.textContent = 'Copied. You can paste it into an email or a note.'; } catch (err) { say.textContent = 'Copying didn’t work in this browser. You can still add your journal to the course PDF at the end of the course.'; }
    });
    clear.addEventListener('click', () => {
      clearTimeout(arm); 
      if (!clear.dataset.sure) { clear.dataset.sure = '1'; clear.textContent = 'Yes, clear everything'; say.textContent = 'This removes everything you wrote here. Select the button again to clear it.'; arm = setTimeout(() => { delete clear.dataset.sure; clear.textContent = 'Clear what I wrote'; say.textContent = ''; }, 8000); return; }
      delete clear.dataset.sure; G.forEach(b => { b.checked = false; }); mine.gcheck = []; T.forEach(t => { t.value = ''; delete mine[t.dataset.keep]; grow(t); }); T.forEach(t => t.dispatchEvent(new Event('wipe'))); keep(); clear.textContent = 'Clear what I wrote'; say.textContent = 'Your journal is clear.';
    });
  }

  /* The closing reflection: their Lesson 1 answers come back, and their choices are kept */
  const looks = $$('#look input'); if (!Array.isArray(mine.look)) mine.look = [];
  looks.forEach(b => { b.checked = mine.look.includes(b.value); b.addEventListener('change', () => { mine.look = looks.filter(x => x.checked).map(x => x.value); keep(); }); });
  const recall = () => {
    const box = by('recall'), dl = $('dl', box); dl.textContent = '';
    $$('#reflect textarea').forEach(t => { if (!t.value.trim()) return; const a = document.createElement('dt'), b = document.createElement('dd'); a.textContent = t.labels[0].textContent; b.textContent = t.value.trim(); dl.append(a, b); });
    box.hidden = !dl.children.length;
  };
  document.addEventListener('lesson', recall); $$('#reflect textarea').forEach(t => t.addEventListener('input', recall)); recall();
  document.addEventListener('lesson', () => $$('.view.on textarea').forEach(grow));
}());
