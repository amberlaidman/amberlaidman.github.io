/* Connects this course to a learning management system (LMS) through SCORM, by Amber Laidman. https://amberlaidman.com/
   It records finished or not and time open, and saves the learner's place, highlights, notes and writing. It never sends a score. */
(function () {
  'use strict';
  const C = window.COURSE, S = window.SETTINGS || {}, NEW = C.version === '2004', started = Date.now();
  const F = NEW
    ? { api: 'API_1484_11', init: 'Initialize', get: 'GetValue', set: 'SetValue', commit: 'Commit', end: 'Terminate', err: 'GetLastError', id: 'cmi.learner_id', mode: 'cmi.mode', status: 'cmi.completion_status', exit: 'cmi.exit', time: 'cmi.session_time' }
    : { api: 'API', init: 'LMSInitialize', get: 'LMSGetValue', set: 'LMSSetValue', commit: 'LMSCommit', end: 'LMSFinish', err: 'LMSGetLastError', id: 'cmi.core.student_id', mode: 'cmi.core.lesson_mode', status: 'cmi.core.lesson_status', exit: 'cmi.core.exit', time: 'cmi.core.session_time' };
  const FAR = window.courseFar || null;   /* set when the course runs from the website inside an LMS */
  const LIMIT = NEW ? 64000 : 4096;

  /* The LMS puts its connection in a window above this one, or in the window that opened it */
  function up(w) { for (let i = 0; i < 100; i++) { try { if (w[F.api]) return w[F.api]; } catch (e) { return null; } if (w.parent === w) return null; w = w.parent; } return null; }
  let api = null, on = false, ended = false;
  try { api = up(window) || (window.opener && up(window.opener)) || (window.top.opener && up(window.top.opener)); } catch (e) { api = null; }
  const ok = v => v === true || String(v) === 'true';
  const call = (k, ...a) => { try { return api[F[k]](...a); } catch (e) { return ''; } };
  if (api) on = ok(call('init', '')) || String(call('err')) === '103';
  const get = k => on ? String(call('get', k) ?? '') : '';
  const put = (k, v) => on && !ended && ok(call('set', k, String(v)));

  /* Each learner's copy on this device is kept apart, so two people sharing a computer never open each other's notes */
  const hash = s => { let a = 5381, b = 52711; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = (a * 33) ^ c; b = (b * 31) ^ c; } return (a >>> 0).toString(36) + (b >>> 0).toString(36); };
  const who = get(F.id), box = on && !who ? 'sessionStorage' : 'localStorage', BOX = C.key + '-lms-' + (on ? hash(who || 'none') : 'off');
  const readBox = () => { try { const x = JSON.parse(window[box].getItem(BOX) || 'null'); return x && typeof x === 'object' ? x : null; } catch (e) { return null; } };
  const mode = get(F.mode), real = !mode || mode === 'normal';

  /* Highlights are saved as a position in the course's own words, so they take little room */
  const tidy = s => s.replace(/\s+/g, ' ').trim(), words = {};
  document.querySelectorAll('.chunk').forEach(c => { words[c.id] = tidy(c.textContent); });
  const pack = x => { const at = x.c && words[x.s] ? words[x.s].indexOf(x.c) : -1; return x.c && at >= 0 ? [x.s, at, x.c.length, hash(x.c).slice(0, 4), x.n || 0, x.t || ''] : [x.s, x.c || '', x.n || 0, x.t || '']; };
  const unpack = a => {
    if (a.length === 4) return { s: a[0], c: a[1] || undefined, n: a[2], t: a[3] };
    const same = c => hash(c).slice(0, 4) === a[3], find = w => { for (let i = 0; i + a[2] <= w.length; i++) if (same(w.substr(i, a[2]))) return w.substr(i, a[2]); return ''; };
    let c = (words[a[0]] || '').substr(a[1], a[2]); if (!same(c)) c = find(words[a[0]] || '');   /* the wording around it changed: look for the same sentence nearby */
    return c && same(c) ? { s: a[0], c, n: a[4], t: a[5] } : a[5] ? { s: a[0], n: 0, t: a[5] } : null;   /* the course changed: keep the note even if its sentence is gone */
  };

  /* What is kept: p = place and finished lessons, n = highlights and notes, m = writing and choices, q = tries at each question */
  const blank = () => ({ p: null, n: [], m: {}, q: {} });
  const KEEP_HERE = C.deviceOnly || [];
  function fromLms() {
    const raw = get('cmi.suspend_data'); if (!raw) return null;
    try { const x = JSON.parse(raw); return { p: x.p || null, n: (x.n || []).map(unpack).filter(Boolean), m: x.m || {}, q: x.q || {} }; } catch (e) { return null; }
  }
  const both = (a, b) => !a || b.includes(a) ? b : !b || a.includes(b) ? a : a + '\n\n' + b;
  /* If the last save here never reached the LMS, put the two copies together and lose nothing */
  function join(l, d) {
    const o = blank(), p = l.p || {}, q = d.p || {};
    o.p = l.p || d.p ? { at: Object.assign({}, p.at), done: [...new Set([...(p.done || []), ...(q.done || [])])], last: q.last || p.last } : null;
    Object.entries(q.at || {}).forEach(([k, v]) => { o.p.at[k] = Math.max(v || 0, o.p.at[k] || 0); });
    o.n = l.n.map(x => Object.assign({}, x));
    d.n.forEach(x => { const y = x.c && o.n.find(z => z.c === x.c && z.s === x.s && (z.n || 0) === (x.n || 0)); if (y) y.t = both(y.t, x.t || ''); else if (x.c || !o.n.some(z => !z.c && z.s === x.s && z.t === x.t)) o.n.push(x); });
    Object.assign(o.m, l.m);
    Object.entries(d.m).forEach(([k, v]) => { o.m[k] = typeof v === 'string' && typeof o.m[k] === 'string' ? both(o.m[k], v) : v; });
    Object.assign(o.q, l.q, d.q);
    return o;
  }
  const mineBox = readBox(), theirs = on ? fromLms() : null;
  let state = blank(), here = (mineBox && mineBox.here) || {}, dirty = false, lastTry = true;
  /* An empty record after an earlier save here means the LMS started this learner over: their notes and writing come back, but not finished lessons */
  let saved = !!theirs; const again = on && !get('cmi.suspend_data') && /^(unknown|not attempted)?$/.test(get(F.status)) && mineBox && mineBox.state && (mineBox.saved || !mineBox.dirty);
  if (!again && on && mineBox && mineBox.saved) saved = true;
  if (again) mineBox.state = Object.assign(blank(), { n: mineBox.state.n || [], m: mineBox.state.m || {} });
  if (mineBox && mineBox.state && (!on || mineBox.dirty || !theirs)) { state = theirs ? join(theirs, mineBox.state) : mineBox.state; dirty = on; }
  else if (theirs) state = theirs;

  function keepHere() { try { window[box].setItem(BOX, JSON.stringify({ state, here, dirty, saved: on && saved })); return true; } catch (e) { return false; } }

  /* Everything that fits goes to the LMS: the place first, then writing, then notes, then plain highlights */
  function wrapUp() {
    const o = { p: state.p, m: {}, n: [], q: state.q }; let all = true;
    const fits = () => JSON.stringify(o).length <= LIMIT;
    Object.entries(state.m).forEach(([k, v]) => { o.m[k] = v; if (!fits()) { delete o.m[k]; all = false; } });
    const notes = state.n.map((x, i) => [x, i]).sort((a, b) => !!b[0].t - !!a[0].t || a[1] - b[1]);
    notes.forEach(([x]) => { o.n.push(pack(x)); if (!fits()) { o.n.pop(); all = false; } });
    return { text: JSON.stringify(o), all };
  }
  let done = /^(completed|passed)$/.test(get(F.status));
  const clock = () => {
    const s = Math.max(0, Math.round((Date.now() - started) / 1000)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, z = s % 60, two = n => String(n).padStart(2, '0');
    return NEW ? 'PT' + h + 'H' + m + 'M' + z + 'S' : String(h).padStart(4, '0') + ':' + two(m) + ':' + two(z);
  };
  let wait = 0;
  function send() {
    clearTimeout(wait); wait = 0; if (!on || ended) return;
    const w = wrapUp(), sent = put('cmi.suspend_data', w.text), back = sent && get('cmi.suspend_data') === w.text;
    if (real) put(F.time, clock());
    if (FAR) { keepHere(); return FAR.save(good => { if (good) saved = true; if (!wait) dirty = !(good && w.all); keepHere(); notice(!good ? 'fail' : !w.all ? 'full' : ''); }); }
    const safe = ok(call('commit', ''));
    if (back && safe) saved = true; dirty = !(w.all && back && safe); keepHere();
    notice(!(back && safe) ? 'fail' : !w.all ? 'full' : '');
  }
  const soon = () => { dirty = true; const kept = keepHere(); lastTry = kept || on; clearTimeout(wait); if (FAR) put('cmi.suspend_data', wrapUp().text);   /* hand it over right away, in case the window closes */
    wait = setTimeout(send, 1500); if (!lastTry) throw new Error('Nothing could be saved'); };
  function finished() {
    const d = (state.p && state.p.done) || [];
    if (!on || !real || done || !C.required.every(n => d.includes(n))) return;
    if (put(F.status, 'completed')) { done = true; send(); }
  }

  /* The course reads and writes through this instead of the browser's own storage */
  const PLACE = C.key, NOTES = C.key + '-notes', MINE = C.key + '-mine';
  window.courseStore = {
    getItem(k) {
      if (k === PLACE) return state.p ? JSON.stringify(state.p) : null;
      if (k === NOTES) return JSON.stringify(state.n);
      if (k === MINE) return JSON.stringify(Object.assign({}, state.m, here));
      return null;
    },
    setItem(k, v) {
      const x = JSON.parse(v);
      if (k === PLACE) state.p = x;
      if (k === NOTES) state.n = x;
      if (k === MINE) { state.m = {}; here = {}; Object.entries(x).forEach(([a, b]) => { if (KEEP_HERE.includes(a)) here[a] = b; else if (!(b && typeof b === 'object' && !Object.keys(b).length)) state.m[a] = b; }); }
      soon(); if (k === PLACE) finished();
    },
    removeItem(k) { if (k === PLACE) { state.p = null; soon(); } }
  };

  /* A line at the top of the page, only when something needs the learner's attention */
  const T = C.text; let bar = null, shown = '', closed = '';
  function notice(kind) {
    if (kind === shown || (kind && kind === closed)) return; shown = kind; if (kind !== closed) closed = '';
    if (!bar) { bar = document.createElement('aside'); bar.className = 'lms-note'; bar.setAttribute('aria-label', 'About saving'); bar.innerHTML = '<p role="status"></p><button type="button">Close</button>'; bar.hidden = true; document.querySelector('header.bar').append(bar); bar.querySelector('button').addEventListener('click', () => { closed = shown; bar.hidden = true; shown = ''; document.querySelector('header.bar a, header.bar button').focus(); }); }
    bar.hidden = !kind; const p = bar.querySelector('p'); p.textContent = ''; if (kind) setTimeout(() => { p.textContent = T[kind]; }, 50);
  }
  if (!on) notice('off');

  /* Knowledge check answers go to the LMS only when settings.js turns them on */
  if (on && real && S.sendAnswers === true) {
    const slug = s => tidy(s).replace(/[’'“”"]/g, '').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 200);
    let count = parseInt(get('cmi.interactions._count'), 10) || 0;
    document.addEventListener('submit', e => {
      const f = e.target; if (!f.matches('form.q[data-answer]')) return;
      const pick = f.querySelector('input:checked'); if (!pick) return;
      const right = pick.value === f.dataset.answer, name = pick.name, n = state.q[name] = (state.q[name] || 0) + 1, i = 'cmi.interactions.' + count++ + '.';
      const opt = v => { const k = f.querySelector('input[value="' + v + '"]'), l = 'abcdefgh'[+v]; return NEW ? l + '-' + slug(k.closest('label').textContent) : l; };
      put(i + 'id', C.key + '-' + name + '-try-' + n); put(i + 'type', 'choice');
      if (NEW) {
        const d = new Date(), z = -d.getTimezoneOffset(), p2 = v => String(Math.floor(Math.abs(v))).padStart(2, '0');
        put(i + 'timestamp', new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 19) + (z < 0 ? '-' : '+') + p2(z / 60) + ':' + p2(z % 60));
        const lg = f.querySelector('legend').cloneNode(true); lg.querySelectorAll('.label').forEach(x => x.remove()); let q = tidy(lg.textContent); if (q.length > 250) q = q.slice(0, 249) + '…'; put(i + 'description', q);
        put(i + 'learner_response', opt(pick.value));
      } else { put(i + 'time', new Date().toTimeString().slice(0, 8)); put(i + 'student_response', opt(pick.value)); }
      put(i + 'correct_responses.0.pattern', opt(f.dataset.answer)); put(i + 'result', right ? 'correct' : NEW ? 'incorrect' : 'wrong');
      try { soon(); } catch (err) { /* the notice covers it */ }
    }, true);
  }

  if (on) {
    if (real && !done) put(F.status, 'incomplete');
    put(F.exit, 'suspend'); finished(); if (dirty) wait = setTimeout(send, 300); else call('commit', '');
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') send(); });
  addEventListener('pagehide', () => { if (!on || ended) return; send(); put(F.exit, 'suspend'); call('end', ''); ended = true; });
  addEventListener('pageshow', e => { if (e.persisted && ended) location.reload(); });
  window.courseLms = { on };
}());
