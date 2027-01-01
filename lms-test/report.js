/* Report parts: reads whatever the store holds, for the admin Reports screen. © 2026 Amber Laidman. All rights reserved. */
(function () {
  'use strict';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const tidy = s => s.replace(/\s+/g, ' ').trim();
  const cache = {};

  /* The course's own pages hold the full questions and answer choices, so read them from there */
  async function catalog(course) {
    if (cache[course.id]) return cache[course.id];
    const html = await (await fetch(course.folder + 'index.html', { cache: 'no-store' })).text();
    const doc = new DOMParser().parseFromString(html, 'text/html'), list = [];
    doc.querySelectorAll('form.q[data-answer]').forEach(f => {
      const first = f.querySelector('input'); if (!first) return;
      const lg = f.querySelector('legend').cloneNode(true); lg.querySelectorAll('.label').forEach(x => x.remove());
      const h = f.querySelector('h3');
      list.push({ name: first.name, title: h ? tidy(h.textContent) : '', question: tidy(lg.textContent), answer: +f.dataset.answer, options: [...f.querySelectorAll('label.opt')].map(l => tidy(l.textContent)) });
    });
    return (cache[course.id] = list);
  }

  const match = (cat, id) => cat.filter(q => id.indexOf('-' + q.name + '-try-') > -1).sort((a, b) => b.name.length - a.name.length)[0];
  const minutes = s => s < 60 ? 'less than a minute' : 'about ' + Math.round(s / 60) + ' minute' + (Math.round(s / 60) === 1 ? '' : 's');

  function rows(course, cat, records) {
    const out = [];
    records.forEach(r => (r.interactions || []).forEach(x => {
      const q = match(cat, x.id || ''); if (!q) return;
      const pick = 'abcdefgh'.indexOf(String(x.learner_response || '').charAt(0)), tryN = (/try-(\d+)$/.exec(x.id) || [])[1] || '';
      out.push({ q, pick, right: x.result === 'correct', tryN, when: x.timestamp || '' });
    }));
    return out;
  }

  /* The knowledge check answer blocks, shared by this dashboard and the admin Reports screen so the same thing is never built twice */
  async function answersFor(blocks) {
    let html = '', any = false, seconds = 0; const csv = [['Course', 'Question', 'Answer chosen', 'Correct', 'Try', 'When']];
    for (const { c, recs } of blocks) {
      let cat = []; try { cat = await catalog(c); } catch (e) { html += '<p class="empty">The course questions could not be loaded, so answers cannot be shown right now.</p>'; }
      const got = rows(c, cat, recs); recs.forEach(r => { seconds += r.seconds || 0; });
      cat.forEach(q => {
        const mine = got.filter(g => g.q === q); if (!mine.length) return; any = true;
        const counts = q.options.map((o, i) => mine.filter(g => g.pick === i).length);
        html += '<div class="q"><p class="qt">' + esc(q.question) + '</p><p class="qn">' + esc(c.title) + ' · ' + mine.length + ' answer' + (mine.length === 1 ? '' : 's') + ' so far</p>';
        q.options.forEach((o, i) => { const w = Math.round(100 * counts[i] / mine.length); html += '<div class="bar' + (i === q.answer ? ' ok' : '') + '"><span class="lab">' + 'ABCDEFGH'[i] + '. ' + esc(o) + (i === q.answer ? ' (correct)' : '') + '</span><span class="tr"><span class="fl" style="width:' + w + '%"></span></span><span class="n">' + counts[i] + ' chose</span></div>'; });
        html += '</div>';
        mine.forEach(g => csv.push([c.title, q.question, g.pick > -1 ? 'ABCDEFGH'[g.pick] + '. ' + q.options[g.pick] : '', g.right ? 'yes' : 'no', g.tryN, g.when]));
      });
    }
    return { html, any, seconds, csv };
  }
  const csvFile = csv => { const text = '\ufeff' + csv.map(r => r.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(',')).join('\r\n'); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' })); a.download = 'lms-answers.csv'; document.body.append(a); a.click(); a.remove(); };

  window.LmsReportParts = { answersFor, csvFile, minutes, esc };
}());
