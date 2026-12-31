/* Runs in the course page on the website when a small file in a learning system (LMS) opened it. By Amber Laidman. https://amberlaidman.com/
   The small file talks to the LMS. This passes saving back and forth, and never learns who the learner is. */
(function () {
  'use strict';
  let x = null; try { x = JSON.parse(window.name); } catch (e) { x = null; }
  const C = window.COURSE;
  if (window.parent === window || !x || x.courseShell !== 1 || x.key !== C.key) return;
  C.version = x.version; window.SETTINGS = { sendAnswers: x.sendAnswers === true };
  const post = m => window.parent.postMessage(Object.assign({ courseKey: C.key }, m), x.origin);
  const keep = () => { try { window.name = JSON.stringify(x); } catch (e) { /* only a reload needs it */ } };
  const waiting = {}; let count = 0;
  addEventListener('message', e => { if (e.source !== window.parent || e.origin !== x.origin || !e.data || e.data.courseKey !== C.key) return; const f = waiting[e.data.saved]; if (f) { delete waiting[e.data.saved]; f(e.data.ok === true); } });
  post({ hello: true });
  if (!x.on) return;
  const get = k => /\._count$/.test(k) ? String(x.answers || 0) : x.vals[k] || '';
  const set = (k, v) => { x.vals[k] = v; const n = /^cmi\.interactions\.(\d+)\.id$/.exec(k); if (n) x.answers = +n[1] + 1; keep(); post({ set: k, to: v }); return 'true'; };
  const yes = () => 'true', none = () => '0';
  window[C.version === '2004' ? 'API_1484_11' : 'API'] = C.version === '2004'
    ? { Initialize: yes, GetValue: get, SetValue: set, Commit: yes, Terminate: yes, GetLastError: none }
    : { LMSInitialize: yes, LMSGetValue: get, LMSSetValue: set, LMSCommit: yes, LMSFinish: yes, LMSGetLastError: none };
  /* Asks the LMS to save, then says whether it did */
  window.courseFar = { save(then) { const n = ++count; waiting[n] = then; post({ save: n }); setTimeout(() => { if (waiting[n]) { delete waiting[n]; then(false); } }, 8000); } };
}());
