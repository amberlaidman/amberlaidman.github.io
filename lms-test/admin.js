/* The admin side: Content and Reports. Everything is kept in this browser only. © 2026 Amber Laidman. All rights reserved. */
(function () {
  'use strict';
  const COURSES = [{ id: 'mindfulness-work', title: 'Mindfulness and Stress Management in the Workplace', short: 'Mindfulness', prefix: 'MIND', type: 'Course', folder: 'course/', access: 'Open with link' }];
  const store = window.LmsStore, parts = window.LmsReportParts, esc = parts.esc;
  const KEY = 'amberlms:admin:v1', FKEY = 'amberlms:adminfilters';
  const $ = id => document.getElementById(id), main = $('main'), msg = $('msg'), dlg = $('dlg');
  const fresh = () => ({ items: {}, assignments: [] });
  const load = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { say('This browser is not letting the page save, so changes will be lost when you leave.'); } };
  let state = load(KEY) || fresh(); const memFilters = { q: '', type: 'all', status: 'all', access: 'all' };
  let filters = Object.assign({}, memFilters, load(FKEY) || {});
  const save = () => put(KEY, state), saveF = () => put(FKEY, filters);
  const item = c => state.items[c.id] || (state.items[c.id] = { status: 'published', deleted: false });
  const say = t => { msg.textContent = t || ''; };
  const course = id => COURSES.find(c => c.id === id);
  const recs = c => store.all().filter(r => r.courseId === c.id);
  const done = r => r.status === 'completed';
  const dueText = d => d ? 'due ' + new Date(d + 'T12:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : 'no due date';
  const ALPHA = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  function makeCode(c) { let code; do { code = c.prefix + '-' + Array.from({ length: 4 }, () => ALPHA[Math.floor(Math.random() * ALPHA.length)]).join(''); } while (state.assignments.some(a => a.code === code)); return code; }
  const linkFor = code => new URL('index.html?code=' + encodeURIComponent(code), location.href).href;
  const labelStatus = s => ({ published: 'Published', unpublished: 'Unpublished', archived: 'Archived' }[s]);
  const clsStatus = s => ({ published: 'pub', unpublished: 'unp', archived: 'arc' }[s]);

  /* ---------- menus and dialogs ---------- */
  let openMenu = null;
  function closeMenu(focus) { if (!openMenu) return; openMenu.pop.hidden = true; openMenu.btn.setAttribute('aria-expanded', 'false'); if (focus) openMenu.btn.focus(); openMenu = null; }
  document.addEventListener('click', e => { if (openMenu && !openMenu.wrap.contains(e.target)) closeMenu(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && openMenu) closeMenu(true); });
  function menu(label, entries) {
    const w = document.createElement('span'); w.className = 'menu';
    w.innerHTML = '<button type="button" class="btn g" aria-haspopup="menu" aria-expanded="false" aria-label="' + esc(label) + '">⋯</button><div class="pop" role="menu" hidden></div>';
    const btn = w.firstChild, pop = w.lastChild;
    entries.forEach(en => {
      const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'menuitem'); if (en.cls) b.className = en.cls; if (en.disabled) b.disabled = true;
      b.innerHTML = esc(en.label) + (en.hint ? '<small>' + esc(en.hint) + '</small>' : ''); b.addEventListener('click', () => { closeMenu(false); en.run(); }); pop.append(b);
    });
    btn.addEventListener('click', () => { const was = openMenu && openMenu.btn === btn; closeMenu(false); if (was) return; pop.hidden = false; btn.setAttribute('aria-expanded', 'true'); openMenu = { wrap: w, pop, btn }; const f = pop.querySelector('button:not([disabled])'); if (f) f.focus(); });
    pop.addEventListener('keydown', e => { const bs = [...pop.querySelectorAll('button:not([disabled])')], i = bs.indexOf(document.activeElement); if (e.key === 'ArrowDown') { e.preventDefault(); bs[(i + 1) % bs.length].focus(); } if (e.key === 'ArrowUp') { e.preventDefault(); bs[(i - 1 + bs.length) % bs.length].focus(); } });
    return w;
  }
  let returnTo = null;
  function ask(html, cls) { returnTo = document.activeElement; dlg.className = cls || ''; dlg.innerHTML = html; dlg.showModal(); return dlg; }
  dlg.addEventListener('close', () => { dlg.innerHTML = ''; if (returnTo && document.contains(returnTo)) returnTo.focus(); });

  /* ---------- actions ---------- */
  function setStatus(c, s, text) { item(c).status = s; save(); say(text); render(); }
  function deleteDialog(c) {
    const n = recs(c).length;
    const d = ask('<h2 id="dlg-t">Delete “' + esc(c.short) + '” for good?</h2><p>' + n + ' ' + (n === 1 ? 'person' : 'people') + ' started it in this browser. Their results will be lost and cannot be brought back. If you want to keep results, choose Archive instead.</p><div class="field"><label for="dn">Type the name to confirm: <b>' + esc(c.short) + '</b></label><input id="dn" autocomplete="off"></div><div class="acts"><button type="button" class="btn danger" id="dgo" disabled>Delete for good</button><button type="button" class="btn g" id="dno">Cancel</button><button type="button" class="btn g" id="dar">Archive instead</button></div>');
    const inp = d.querySelector('#dn'), go = d.querySelector('#dgo');
    inp.addEventListener('input', () => { go.disabled = inp.value.trim().toLowerCase() !== c.short.toLowerCase(); });
    d.querySelector('#dno').addEventListener('click', () => d.close());
    d.querySelector('#dar').addEventListener('click', () => { d.close(); setStatus(c, 'archived', 'Archived. It is hidden and takes no new people, and its results stay in reports.'); });
    go.addEventListener('click', () => { store.clear(c.id); state.assignments = state.assignments.filter(a => a.courseId !== c.id); item(c).deleted = true; save(); d.close(); say('Deleted for good: ' + c.short + ' and its results.'); render(); });
  }
  function dueDialog(a) {
    const d = ask('<h2 id="dlg-t">Change due date</h2><div class="field"><label for="dd">Due date for ' + esc(a.group) + ' (leave empty for none)</label><input id="dd" type="date" value="' + esc(a.due || '') + '"></div><div class="acts"><button type="button" class="btn" id="dok">Save</button><button type="button" class="btn g" id="dno">Cancel</button></div>', 'plain');
    d.querySelector('#dno').addEventListener('click', () => d.close());
    d.querySelector('#dok').addEventListener('click', () => { a.due = d.querySelector('#dd').value; save(); d.close(); say('Due date for ' + a.group + ' is now ' + dueText(a.due) + '.'); render(); });
  }
  function assignMenu(a) {
    return menu('Actions for ' + a.group, [
      { label: a.on ? 'Turn off' : 'Turn on', hint: a.on ? 'New people cannot join. People already in can finish.' : 'New people can join with the code again.', run: () => { a.on = !a.on; save(); say(a.group + ' is now ' + (a.on ? 'on' : 'off') + '.'); render(); } },
      { label: 'Replace code', hint: 'New code and link. The old ones stop working.', run: () => { a.code = makeCode(course(a.courseId)); save(); say('New code for ' + a.group + ': ' + a.code + '. The old code and link stop working.'); render(); } },
      { label: 'Change due date', run: () => dueDialog(a) }]);
  }

  /* ---------- Content ---------- */
  function contentView() {
    const list = COURSES.filter(c => !item(c).deleted);
    let h = '<h2>Content</h2>';
    h += '<form class="filters" role="search" onsubmit="return false"><label for="f-q">Search content</label><input id="f-q" type="search" placeholder="Search content" value="' + esc(filters.q) + '">'
      + sel('f-type', 'Type', filters.type, [['all', 'Type: All'], ['Course', 'Courses'], ['Training plan', 'Training plans'], ['Live session', 'Live sessions']])
      + sel('f-status', 'Status', filters.status, [['all', 'Status: All'], ['published', 'Published'], ['unpublished', 'Unpublished'], ['archived', 'Archived']])
      + sel('f-access', 'Access', filters.access, [['all', 'Access: All'], ['Open with link', 'Open with link'], ['Invite only', 'Invite only'], ['Private', 'Private']])
      + '<span class="hint">Filters you used last stay when you come back.</span></form>';
    const shown = list.filter(c => (!filters.q || c.title.toLowerCase().includes(filters.q.toLowerCase())) && (filters.type === 'all' || c.type === filters.type) && (filters.status === 'all' || item(c).status === filters.status) && (filters.access === 'all' || c.access === filters.access));
    if (!list.length) h += '<div class="empty"><p>Nothing here. The test build has only the Mindfulness course, and it was deleted.</p><button type="button" class="btn" id="reset">Put the Mindfulness course back</button></div>';
    else if (!shown.length) h += '<div class="empty">No content matches these filters. Change a filter to see more.</div>';
    else {
      h += '<div class="card tbl-wrap"><table><caption class="sm" style="text-align:left;position:absolute;left:-9999px">Content</caption><thead><tr><th scope="col">Name</th><th scope="col">Type</th><th scope="col">Status</th><th scope="col">Access</th><th scope="col">Started</th><th scope="col">Finished</th><th scope="col"><span style="position:absolute;left:-9999px">Actions</span></th></tr></thead><tbody id="rows"></tbody></table></div>';
    }
    h += '<p class="hint">Type options are Courses, Training plans and Live sessions. Only Mindfulness exists in this test build. Unpublishing or archiving a course takes it away for new people in the player on this browser; people who already started can still finish. The player does not read codes or groups yet.</p>';
    main.innerHTML = h;
    const rb = $('reset'); if (rb) rb.addEventListener('click', () => { state.items = {}; save(); say('The Mindfulness course is back.'); render(); });
    const q = $('f-q'); if (q) { q.addEventListener('input', () => { filters.q = q.value; saveF(); drawRows(shown, list); }); }
    ['type', 'status', 'access'].forEach(k => { const s = $('f-' + k); if (s) s.addEventListener('change', () => { filters[k] = s.value; saveF(); contentView(); $('f-' + k).focus(); }); });
    drawRows(shown, list);
  }
  const sel = (id, label, val, opts) => '<label for="' + id + '">' + label + '</label><select id="' + id + '">' + opts.map(o => '<option value="' + esc(o[0]) + '"' + (o[0] === val ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') + '</select>';
  function drawRows(shown) {
    const tb = $('rows'); if (!tb) return; tb.innerHTML = '';
    shown.forEach(c => {
      const it = item(c), r = recs(c), tr = document.createElement('tr');
      tr.innerHTML = '<th scope="row" class="rn">' + esc(c.title) + '</th><td data-label="Type">' + c.type + '</td><td data-label="Status"><span class="b ' + clsStatus(it.status) + '">' + labelStatus(it.status) + '</span></td><td data-label="Access">' + esc(c.access) + '</td><td data-label="Started">' + r.length + '</td><td data-label="Finished">' + r.filter(done).length + '</td><td></td>';
      const acts = document.createElement('div'); acts.className = 'acts';
      const as = document.createElement('a'); as.className = 'btn'; as.href = '#assign/' + c.id; as.textContent = 'Assign'; as.style.textDecoration = 'none'; as.style.display = 'inline-flex'; as.style.alignItems = 'center'; as.setAttribute('aria-label', 'Assign ' + c.short);
      const rp = document.createElement('a'); rp.className = 'btn g'; rp.href = '#report'; rp.textContent = 'Report'; rp.style.cssText = 'text-decoration:none;display:inline-flex;align-items:center'; rp.setAttribute('aria-label', 'Report for ' + c.short);
      const st = it.status;
      acts.append(as, rp, menu('More actions for ' + c.short, [
        st === 'published' ? { label: 'Unpublish', hint: 'Hides it. You can turn it back on.', run: () => setStatus(c, 'unpublished', c.short + ' is now Unpublished.') } : { label: 'Publish', hint: 'Shows it to learners again.', run: () => setStatus(c, 'published', c.short + ' is now Published.') },
        st === 'archived' ? { label: 'Restore from archive', hint: 'Moves it back to Unpublished.', run: () => setStatus(c, 'unpublished', c.short + ' is back, as Unpublished.') } : { label: 'Archive', hint: 'Hides it, no new people, results stay in reports.', run: () => setStatus(c, 'archived', c.short + ' is now Archived.') },
        { label: 'Delete for good', hint: st === 'unpublished' ? 'Cannot be undone.' : 'Only when Unpublished. Cannot be undone.', cls: 'del', disabled: st !== 'unpublished', run: () => deleteDialog(c) }]));
      tr.lastChild.append(acts); tb.append(tr);
      const as2 = state.assignments.filter(a => a.courseId === c.id);
      if (as2.length) {
        const t2 = document.createElement('tr'); t2.className = 'assign-row'; const td = document.createElement('td'); td.colSpan = 7; td.innerHTML = '<h3>Assignments</h3>'; t2.append(td);
        as2.forEach(a => {
          const row = document.createElement('div'); row.className = 'arow';
          row.innerHTML = '<span class="name">' + esc(a.group) + '</span><span class="sm">' + esc(a.code) + ' · ' + dueText(a.due) + '</span><span class="b ' + (a.on ? 'on' : 'off') + '">' + (a.on ? 'On' : 'Off') + '</span><span class="sm">Joined and finished counts start with the shared store (a later build)</span>';
          const lk = document.createElement('a'); lk.href = '#created/' + a.id; lk.textContent = 'Link and QR code'; lk.className = 'sm'; row.append(lk, assignMenu(a)); td.append(row);
        });
        tb.append(t2);
      }
    });
  }

  /* ---------- Assign and Created ---------- */
  function assignView(id) {
    const c = course(id); if (!c) return notFound();
    main.innerHTML = '<div class="crumb"><a href="#content">Content</a> › ' + esc(c.short) + ' › Assign</div><h2>Assign</h2><div class="note">In this test build the code and link are saved here, but the player does not read them yet. Joining by code starts in a later build.</div>'
      + '<form class="card" id="af"><div class="field"><span class="sm">1. Content</span><p style="margin:2px 0"><b>' + esc(c.title) + '</b></p><span class="sm">Chosen from the row you came from</span></div>'
      + '<div class="field"><label for="ag">2. Group name</label><input id="ag" required aria-describedby="ag-h" autocomplete="off"><div class="sm" id="ag-h">Anyone who enters this group\'s code joins it and gets this content. No names or emails.</div></div>'
      + '<div class="field"><label for="ad">3. Optional due date</label><input id="ad" type="date"></div><div class="acts" style="justify-content:flex-start"><button class="btn" type="submit">Create assignment</button><a class="btn g" href="#content" style="text-decoration:none;display:inline-flex;align-items:center">Cancel</a></div></form>';
    $('ag').focus();
    $('af').addEventListener('submit', e => { e.preventDefault(); const g = $('ag').value.trim(); if (!g) return; const a = { id: 'a' + Date.now().toString(36), courseId: c.id, group: g, code: makeCode(c), due: $('ad').value, on: true }; state.assignments.push(a); save(); location.hash = '#created/' + a.id; });
  }
  function createdView(id) {
    const a = state.assignments.find(x => x.id === id); if (!a) return notFound(); const c = course(a.courseId), link = linkFor(a.code);
    main.innerHTML = '<div class="crumb"><a href="#content">Content</a> › ' + esc(c.short) + ' › Assign</div><h2>Assignment created</h2><div class="note">In this test build the code and link are saved here, but the player does not read them yet.</div>'
      + '<div class="card created"><div style="flex:1 1 22rem"><div class="sm">' + esc(a.group) + ' · ' + dueText(a.due) + '</div><div class="field" style="margin-top:12px"><label for="lk">Link to share</label><div class="linkbox"><input id="lk" readonly value="' + esc(link) + '"><button type="button" class="btn" id="cp">Copy link</button></div></div>'
      + '<div class="sm">Code, if someone needs to type it</div><p class="codebig" id="cd">' + esc(a.code) + '</p><a class="btn g" href="#content" style="text-decoration:none;display:inline-flex;align-items:center">Back to Content</a></div>'
      + '<div><div class="sm" id="qrl">QR code of the same link</div><div class="qr"><canvas id="qr" role="img" aria-labelledby="qrl"></canvas></div><div style="margin-top:10px"><button type="button" class="btn g" id="dq">Download picture</button></div></div></div>';
    const qr = qrcode(0, 'M'); qr.addData(link); qr.make(); const n = qr.getModuleCount(), px = 5, pad = 4, cv = $('qr'); cv.width = cv.height = (n + pad * 2) * px;
    const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = '#1e2a2e';
    for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (qr.isDark(r, k)) g.fillRect((k + pad) * px, (r + pad) * px, px, px);
    cv.setAttribute('aria-label', 'QR code for the link to ' + a.group);
    $('cp').addEventListener('click', async () => { try { await navigator.clipboard.writeText(link); say('Link copied.'); } catch (e) { $('lk').select(); say('Select the link and copy it with your keyboard.'); } });
    $('dq').addEventListener('click', () => cv.toBlob(b => { const u = document.createElement('a'); u.href = URL.createObjectURL(b); u.download = 'qr-' + a.code + '.png'; document.body.append(u); u.click(); u.remove(); }));
  }

  /* ---------- Reports ---------- */
  let rep = { group: 'all' };
  async function reportView() {
    const c = COURSES[0], gs = state.assignments.filter(a => a.courseId === c.id);
    main.innerHTML = '<h2>Reports</h2><div class="row"><div class="card"><label for="rc" class="sm">1. Choose content</label><br><select id="rc" class="btn g"><option>' + esc(c.title) + '</option></select></div>'
      + '<div class="card"><label for="rg" class="sm">2. Choose a group</label><br><select id="rg" class="btn g"><option value="all">All groups</option>' + gs.map(a => '<option value="' + a.id + '">' + esc(a.group) + ' (' + esc(a.code) + ')</option>').join('') + '<option value="direct">No group (opened directly)</option></select>'
      + (gs.length ? '' : '<div class="sm">No groups yet. Groups appear when you create an assignment from Content.</div>') + '</div></div><div id="rbody"></div>';
    const rg = $('rg'); if ([...rg.options].some(o => o.value === rep.group)) rg.value = rep.group; else rep.group = 'all';
    rg.addEventListener('change', () => { rep.group = rg.value; body(); }); await body();
    async function body() {
      const r = recs(c), b = $('rbody'), isGroup = rep.group !== 'all' && rep.group !== 'direct', a = state.assignments.find(x => x.id === rep.group);
      if (isGroup && a) { b.innerHTML = '<div class="note">' + esc(a.group) + ' (' + esc(a.code) + ', ' + dueText(a.due) + '): this browser cannot tell which code people used, so group numbers start with the shared store in a later build. Choose All groups to see everyone in this browser.</div>'; return; }
      const started = r.length, fin = r.filter(done).length;
      let h = (rep.group === 'direct' ? '<div class="note">In this test build everyone in this browser counts as opened directly.</div>' : '') + '<div class="row"><div class="card"><div class="sm">Started</div><div class="big">' + started + '</div></div><div class="card"><div class="sm">Finished</div><div class="big">' + fin + '</div></div></div><h2 style="font-size:1.5rem">Knowledge check answers</h2>';
      const ans = await parts.answersFor([{ c, recs: r }]); h += ans.html;
      if (!ans.any) h += '<div class="empty">No knowledge check answers yet. Answer a question in the course and it appears here, with the full question.</div>';
      h += '<p class="sm">Time spent, for information only: ' + (ans.seconds ? parts.minutes(ans.seconds) + ' in this browser' : 'none recorded yet') + '. Finishing never depends on time. Nobody is identified by name.</p><div class="acts" style="justify-content:flex-start;margin-top:10px"><button type="button" class="btn g" id="dl">Download answers (spreadsheet file)</button><button type="button" class="btn g" id="clear">Clear results in this browser</button></div><p class="sm" id="clear-note" role="status"></p>';
      b.innerHTML = h; $('dl').addEventListener('click', () => parts.csvFile(ans.csv));
      const clr = $('clear'); let armed = false;
      clr.addEventListener('click', () => { if (!armed) { armed = true; clr.textContent = 'Select again to clear everything'; $('clear-note').textContent = 'This removes all saved results and notes for the courses here, in this browser only.'; return; } COURSES.forEach(c => store.clear(c.id)); say('Results cleared in this browser.'); body(); });
    }
  }
  const notFound = () => { main.innerHTML = '<h2>Not found</h2><p>That page is not in this test build. <a href="#content">Go to Content</a>.</p>'; };

  /* ---------- routing ---------- */
  async function render() {
    closeMenu(false); const [v, id] = (location.hash.slice(1) || 'content').split('/');
    $('nav-content').removeAttribute('aria-current'); $('nav-report').removeAttribute('aria-current');
    if (v === 'content' || v === 'assign' || v === 'created') $('nav-content').setAttribute('aria-current', 'page'); if (v === 'report') $('nav-report').setAttribute('aria-current', 'page');
    if (v === 'content') contentView(); else if (v === 'assign') assignView(id); else if (v === 'created') createdView(id); else if (v === 'report') await reportView(); else notFound();
    document.title = ({ content: 'Content', assign: 'Assign', created: 'Assignment created', report: 'Reports' }[v] || 'Not found') + ' · Amber\'s LMS admin';
  }
  let last = null;
  window.addEventListener('hashchange', () => { say(''); render(); main.focus(); });
  render();
}());
