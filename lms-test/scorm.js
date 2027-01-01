/* A small SCORM 2004 player connection (API_1484_11) for Amber's LMS test build. It records finished or not, time, place, saved notes
   and knowledge check answers, with no names. © 2026 Amber Laidman. All rights reserved. */
(function () {
  'use strict';
  const MESSAGES = { 0: 'No error', 101: 'General exception', 102: 'General initialization failure', 103: 'Already initialized', 104: 'Content instance terminated', 111: 'General termination failure', 112: 'Termination before initialization', 113: 'Termination after termination', 122: 'Retrieve data before initialization', 123: 'Retrieve data after termination', 132: 'Store data before initialization', 133: 'Store data after termination', 351: 'General set failure', 142: 'Commit before initialization', 391: 'General commit failure', 401: 'Undefined data model element', 403: 'Data model element value not initialized', 404: 'Data model element is read only', 405: 'Data model element is write only', 406: 'Data model element type mismatch', 407: 'Data model element value out of range' };
  const STATUS = ['completed', 'incomplete', 'not attempted', 'unknown'], SUCCESS = ['passed', 'failed', 'unknown'], EXIT = ['time-out', 'suspend', 'logout', 'normal', ''];
  const DURATION = /^P(?=\d|T\d)(?:\d+Y)?(?:\d+M)?(?:\d+D)?(?:T(?=\d)(?:\d+H)?(?:\d+M)?(?:\d+(?:\.\d+)?S)?)?$/;
  const seconds = d => { const m = /^P(?:(\d+)Y)?(?:(\d+)M)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+(?:\.\d+)?)S)?)?$/.exec(d); if (!m) return 0; const n = i => parseFloat(m[i] || 0); return Math.round(n(1) * 31536000 + n(2) * 2592000 + n(3) * 86400 + n(4) * 3600 + n(5) * 60 + n(6)); };
  const iso = s => 'PT' + Math.floor(s / 3600) + 'H' + Math.floor(s / 60) % 60 + 'M' + (s % 60) + 'S';
  const code = () => { const a = new Uint8Array(6); (self.crypto || window.crypto).getRandomValues(a); return Array.from(a, x => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[x % 32]).join(''); };

  window.makeLmsApi = function (course, store, problem) {
    let phase = 0, err = 0, base = 0, session = 0;
    let rec = store.load(course.id) || { v: 1, courseId: course.id, learner: code(), status: 'unknown', success: 'unknown', location: '', suspend: '', seconds: 0, sessions: 0, interactions: [], firstSeen: null, lastSeen: null };
    const fail = c => { err = c; return 'false'; }, ok = () => { err = 0; return 'true'; };
    const stamp = () => new Date().toISOString();
    function persist() {
      rec.seconds = base + session; rec.lastSeen = stamp();
      const saved = store.save(course.id, rec); if (!saved && problem) problem('save');
      return saved;
    }
    const interaction = /^cmi\.interactions\.(\d+)\.(id|type|timestamp|weighting|learner_response|result|latency|description|objectives\._count|correct_responses\._count|correct_responses\.(\d+)\.pattern)$/;
    const api = {
      Initialize(p) {
        if (p !== '') return fail(201);
        if (phase === 1) return fail(103); if (phase === 2) return fail(104);
        phase = 1; base = rec.seconds || 0; session = 0; rec.sessions = (rec.sessions || 0) + 1; rec.firstSeen = rec.firstSeen || stamp(); persist(); return ok();
      },
      Terminate(p) {
        if (p !== '') return fail(201); if (phase === 0) return fail(112); if (phase === 2) return fail(113);
        persist(); phase = 2; return ok();
      },
      GetValue(k) {
        if (phase === 0) { err = 122; return ''; } if (phase === 2) { err = 123; return ''; }
        err = 0; k = String(k);
        switch (k) {
          case 'cmi._version': return '1.0';
          case 'cmi.completion_status': return rec.status;
          case 'cmi.success_status': return rec.success;
          case 'cmi.credit': return 'credit';
          case 'cmi.mode': return 'normal';
          case 'cmi.entry': return rec.suspend ? 'resume' : 'ab-initio';
          case 'cmi.learner_id': return rec.learner;
          case 'cmi.learner_name': return '';
          case 'cmi.location': return rec.location || (err = 403, '');
          case 'cmi.suspend_data': return rec.suspend || (err = 403, '');
          case 'cmi.total_time': return iso(base);
          case 'cmi.exit': case 'cmi.session_time': err = 405; return '';
          case 'cmi.interactions._count': return String(rec.interactions.length);
          case 'cmi.objectives._count': case 'cmi.comments_from_learner._count': case 'cmi.comments_from_lms._count': return '0';
        }
        const m = interaction.exec(k);
        if (m) {
          const x = rec.interactions[+m[1]]; if (!x) { err = 301; return ''; }
          if (m[3] !== undefined) { const r = x.correct || []; if (r[+m[3]] === undefined) { err = 301; return ''; } return r[+m[3]]; }
          if (m[2] === 'correct_responses._count') return String((x.correct || []).length);
          if (m[2] === 'objectives._count') return '0';
          const v = x[m[2]]; if (v === undefined) { err = 403; return ''; } return String(v);
        }
        err = 401; return '';
      },
      SetValue(k, v) {
        if (phase === 0) return fail(132); if (phase === 2) return fail(133);
        k = String(k); v = String(v);
        switch (k) {
          case 'cmi.completion_status': if (!STATUS.includes(v)) return fail(406); rec.status = v; persist(); return ok();
          case 'cmi.success_status': if (!SUCCESS.includes(v)) return fail(406); rec.success = v; persist(); return ok();
          case 'cmi.exit': if (!EXIT.includes(v)) return fail(406); rec.exit = v; return ok();
          case 'cmi.location': if (v.length > 1000) return fail(407); rec.location = v; persist(); return ok();
          case 'cmi.suspend_data': if (v.length > 64000) return fail(407); rec.suspend = v; persist(); return ok();
          case 'cmi.session_time': if (!DURATION.test(v)) return fail(406); session = seconds(v); persist(); return ok();
          case 'cmi._version': case 'cmi.learner_id': case 'cmi.learner_name': case 'cmi.mode': case 'cmi.credit': case 'cmi.entry': case 'cmi.total_time': case 'cmi.interactions._count': return fail(404);
        }
        const m = interaction.exec(k);
        if (m) {
          const n = +m[1];
          if (n > rec.interactions.length) return fail(351);
          if (n === rec.interactions.length) rec.interactions.push({ correct: [] });
          const x = rec.interactions[n];
          if (m[3] !== undefined) { x.correct = x.correct || []; x.correct[+m[3]] = v; }
          else if (/_count$/.test(m[2])) return fail(404);
          else x[m[2]] = v;
          persist(); return ok();
        }
        return fail(401);
      },
      Commit(p) { if (p !== '') return fail(201); if (phase === 0) return fail(142); if (phase === 2) return fail(113); return persist() ? ok() : fail(391); },
      GetLastError() { return String(err); },
      GetErrorString(c) { return MESSAGES[c] || ''; },
      GetDiagnostic(c) { return MESSAGES[c || err] || ''; }
    };
    api.rec = () => rec;
    return api;
  };
}());
