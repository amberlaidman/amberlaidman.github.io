/* Where results are kept. The player and dashboard only talk to this small object, so a shared store can replace it later without changing anything else.
   This first version keeps results in the browser that is open, and nowhere else. © 2026 Amber Laidman. All rights reserved. */
(function () {
  'use strict';
  const PREFIX = 'amberlms:v1:';
  const test = () => { try { const k = PREFIX + 'test'; localStorage.setItem(k, '1'); localStorage.removeItem(k); return true; } catch (e) { return false; } };
  const memory = {};   /* used for the visit only if the browser refuses to save */
  window.LmsStore = {
    name: 'this browser',
    available: test,
    load(courseId) {
      try { const x = JSON.parse(localStorage.getItem(PREFIX + courseId) || 'null'); return x && typeof x === 'object' ? x : (memory[courseId] || null); } catch (e) { return memory[courseId] || null; }
    },
    save(courseId, record) {
      memory[courseId] = record;
      try { localStorage.setItem(PREFIX + courseId, JSON.stringify(record)); return true; } catch (e) { return false; }
    },
    all() {
      const out = [];
      try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith(PREFIX) && k !== PREFIX + 'test') { try { const r = JSON.parse(localStorage.getItem(k)); if (r && r.courseId) out.push(r); } catch (e) { /* skip */ } } } } catch (e) { /* none */ }
      Object.keys(memory).forEach(id => { if (!out.some(r => r.courseId === id)) out.push(memory[id]); });
      return out;
    },
    clear(courseId) {
      delete memory[courseId];
      try { localStorage.removeItem(PREFIX + courseId); } catch (e) { /* nothing to clear */ }
      /* the course also keeps its own second copy on the device; clear that too so a test starts clean */
      try { Object.keys(localStorage).filter(k => k.indexOf('-lms-') > -1 || k.indexOf('mindfulness-work') === 0).forEach(k => localStorage.removeItem(k)); } catch (e) { /* nothing */ }
    }
  };
}());
