/* AI Command Center — view renderers and event wiring. */
(function () {
  'use strict';

  var S = window.Store;
  function st() { return S.state; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function qs(el, sel) { return el.querySelector(sel); }
  function qsa(el, sel) { return Array.prototype.slice.call(el.querySelectorAll(sel)); }
  function on(el, sel, ev, fn) {
    qsa(el, sel).forEach(function (n) { n.addEventListener(ev, function (e) { fn(e, n); }); });
  }
  function agentName(id) { return window.Agents.byId(id).name; }
  function projectTitle(id) {
    var p = st().projects.filter(function (x) { return x.id === id; })[0];
    return p ? p.title : '';
  }
  function priBadge(p) {
    var cls = p === 'High' ? 'badge-high' : p === 'Medium' ? 'badge-med' : 'badge-low';
    return '<span class="badge ' + cls + '">' + esc(p) + '</span>';
  }
  function statusBadge(s) {
    var cls = s === 'Done' || s === 'Approved' ? 'badge-ok' : s === 'Rejected' ? 'badge-danger' : s === 'Pending' ? 'badge-gold' : 'badge-teal';
    return '<span class="badge ' + cls + '">' + esc(s) + '</span>';
  }
  function download(filename, text, mime) {
    var blob = new Blob([text], { type: mime || 'text/plain;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
  }
  function copyText(text, label) {
    function done() { window.UI.toast((label || 'Text') + ' copied. Paste it wherever you need it.'); }
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); done(); } catch (e) { window.UI.toast('Copy failed — select the text and copy manually.', 'error'); }
      ta.remove();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(fallback);
    } else fallback();
  }
  function openChatGPT(prompt) {
    var url = 'https://chatgpt.com/?q=' + encodeURIComponent(prompt.slice(0, 3500));
    var w = window.open(url, '_blank', 'noopener');
    if (!w) {
      copyText(prompt, 'Prompt');
      window.UI.toast('ChatGPT did not open automatically, so the prompt was copied — paste it into ChatGPT.');
    } else {
      window.UI.toast('Opening ChatGPT with your prompt. If it arrives empty, use Copy and paste.');
    }
    S.log('handoff', 'Opened ChatGPT with a generated prompt.');
  }
  function daysUntil(iso) {
    var a = new Date(S.todayISO() + 'T12:00:00'), b = new Date(iso + 'T12:00:00');
    return Math.round((b - a) / 86400000);
  }
  function countdownChip(iso) {
    var d = daysUntil(iso);
    if (d === 0) return '<span class="badge badge-gold">Today</span>';
    if (d === 1) return '<span class="badge badge-teal">Tomorrow</span>';
    if (d > 1) return '<span class="badge badge-teal">In ' + d + ' days</span>';
    return '<span class="badge">' + Math.abs(d) + ' day' + (Math.abs(d) === 1 ? '' : 's') + ' ago</span>';
  }
  function taskDueClass(t) {
    if (t.status === 'Done') return '';
    if (t.due && t.due < S.todayISO()) return 'badge-danger';
    if (t.due === S.todayISO()) return 'badge-gold';
    return '';
  }
  function pendingCounts() {
    return {
      memory: st().memories.filter(function (m) { return m.status === 'pending'; }).length,
      approvals: st().approvals.filter(function (a) { return a.status === 'Pending'; }).length
    };
  }

  /* ---------- shared task/project fragments ---------- */
  function taskItemHTML(t) {
    var done = t.status === 'Done';
    return '<div class="item' + (done ? ' done' : '') + '">' +
      '<button class="check' + (done ? ' on' : '') + '" data-task-toggle="' + t.id + '" aria-label="' + (done ? 'Mark not done' : 'Mark done') + '">' + (done ? '✓' : '') + '</button>' +
      '<div style="flex:1;min-width:0"><div class="item-title">' + esc(t.title) + '</div>' +
      (t.notes ? '<div class="small">' + esc(t.notes) + '</div>' : '') +
      '<div class="row mt-sm">' + priBadge(t.priority) +
      (t.due ? '<span class="badge ' + taskDueClass(t) + '">' + esc(S.fmtDate(t.due)) + '</span>' : '') +
      (t.projectId ? '<span class="badge">' + esc(projectTitle(t.projectId)) + '</span>' : '') +
      '<span class="badge">' + esc(t.status) + '</span></div></div>' +
      '<div class="row"><button class="btn btn-ghost btn-sm" data-task-edit="' + t.id + '">Edit</button>' +
      '<button class="btn btn-danger btn-sm" data-task-del="' + t.id + '">Delete</button></div></div>';
  }
  function wireTaskItems(el, rerender) {
    on(el, '[data-task-toggle]', 'click', function (e, n) {
      var t = st().tasks.filter(function (x) { return x.id === n.getAttribute('data-task-toggle'); })[0];
      if (!t) return;
      t.status = t.status === 'Done' ? 'To do' : 'Done';
      t.updatedAt = S.nowISO(); S.save();
      S.log('task', (t.status === 'Done' ? 'Completed task: ' : 'Reopened task: ') + t.title);
      rerender();
    });
    on(el, '[data-task-edit]', 'click', function (e, n) { taskForm(n.getAttribute('data-task-edit'), rerender); });
    on(el, '[data-task-del]', 'click', function (e, n) {
      var id = n.getAttribute('data-task-del');
      var t = st().tasks.filter(function (x) { return x.id === id; })[0];
      window.UI.confirm('Delete this task?', '"' + (t ? t.title : '') + '" will be permanently removed.').then(function (ok) {
        if (!ok) return;
        st().tasks = st().tasks.filter(function (x) { return x.id !== id; });
        S.save(); S.log('task', 'Deleted task: ' + (t ? t.title : id));
        window.UI.toast('Task deleted.'); rerender();
      });
    });
  }
  function agentOptions(selected) {
    return window.Agents.list.map(function (a) {
      return '<option value="' + a.id + '"' + (a.id === selected ? ' selected' : '') + '>' + esc(a.name) + '</option>';
    }).join('');
  }
  function projectOptions(selected, allowNone) {
    var html = allowNone ? '<option value="">No project</option>' : '';
    return html + st().projects.map(function (p) {
      return '<option value="' + p.id + '"' + (p.id === selected ? ' selected' : '') + '>' + esc(p.title) + '</option>';
    }).join('');
  }

  /* ---------- forms (modals) ---------- */
  function taskForm(id, rerender, preset) {
    var t = id ? st().tasks.filter(function (x) { return x.id === id; })[0] : null;
    preset = preset || {};
    var v = t || { title: preset.title || '', notes: preset.notes || '', priority: 'Medium', status: 'To do', due: preset.due || S.todayISO(), projectId: preset.projectId || '', agentId: preset.agentId || 'organization' };
    window.UI.openModal(t ? 'Edit task' : 'Add task',
      '<form id="taskForm"><label for="tf-title">Title</label><input id="tf-title" name="title" type="text" required value="' + esc(v.title) + '">' +
      '<label for="tf-notes">Notes</label><textarea id="tf-notes" name="notes">' + esc(v.notes) + '</textarea>' +
      '<div class="form-grid"><div><label for="tf-pri">Priority</label><select id="tf-pri" name="priority">' +
      ['High', 'Medium', 'Low'].map(function (p) { return '<option' + (p === v.priority ? ' selected' : '') + '>' + p + '</option>'; }).join('') + '</select></div>' +
      '<div><label for="tf-status">Status</label><select id="tf-status" name="status">' +
      ['To do', 'Doing', 'Done'].map(function (p) { return '<option' + (p === v.status ? ' selected' : '') + '>' + p + '</option>'; }).join('') + '</select></div>' +
      '<div><label for="tf-due">Due date</label><input id="tf-due" name="due" type="date" value="' + esc(v.due || '') + '"></div>' +
      '<div><label for="tf-agent">Agent</label><select id="tf-agent" name="agentId">' + agentOptions(v.agentId) + '</select></div>' +
      '<div class="full"><label for="tf-proj">Project</label><select id="tf-proj" name="projectId">' + projectOptions(v.projectId, true) + '</select></div></div>' +
      '<div class="form-error" id="tf-err"></div><div class="row mt"><button class="btn btn-gold" type="submit">' + (t ? 'Save changes' : 'Add task') + '</button>' +
      '<button class="btn btn-ghost" type="button" data-close>Cancel</button></div></form>');
    qs(document, '#taskForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var f = new FormData(e.target);
      var title = String(f.get('title') || '').trim();
      if (!title) { qs(document, '#tf-err').textContent = 'A title is required.'; return; }
      var data = { title: title, notes: String(f.get('notes') || ''), priority: f.get('priority'), status: f.get('status'), due: f.get('due') || '', projectId: f.get('projectId') || '', agentId: f.get('agentId'), updatedAt: S.nowISO() };
      if (t) { Object.assign(t, data); S.log('task', 'Updated task: ' + title); }
      else { data.id = S.uid(); data.createdAt = S.nowISO(); st().tasks.unshift(data); S.log('task', 'Created task: ' + title); }
      S.save(); window.UI.closeModal(); window.UI.toast('Task saved.'); rerender();
    });
  }

  function projectForm(id, rerender, preset) {
    var p = id ? st().projects.filter(function (x) { return x.id === id; })[0] : null;
    preset = preset || {};
    var v = p || { title: preset.title || '', description: preset.description || '', status: 'Planning', agentId: preset.agentId || 'business', progress: 0, nextStep: preset.nextStep || '', notes: preset.notes || '' };
    window.UI.openModal(p ? 'Edit project' : 'Add project',
      '<form id="projForm"><label for="pf-title">Title</label><input id="pf-title" name="title" type="text" required value="' + esc(v.title) + '">' +
      '<label for="pf-desc">Description</label><textarea id="pf-desc" name="description">' + esc(v.description) + '</textarea>' +
      '<div class="form-grid"><div><label for="pf-status">Status</label><select id="pf-status" name="status">' +
      ['Idea', 'Planning', 'Active', 'Paused', 'Done'].map(function (s) { return '<option' + (s === v.status ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></div>' +
      '<div><label for="pf-agent">Lead agent</label><select id="pf-agent" name="agentId">' + agentOptions(v.agentId) + '</select></div>' +
      '<div><label for="pf-prog">Progress %</label><input id="pf-prog" name="progress" type="number" min="0" max="100" value="' + esc(v.progress) + '"></div></div>' +
      '<label for="pf-next">Next step</label><input id="pf-next" name="nextStep" type="text" value="' + esc(v.nextStep) + '">' +
      '<label for="pf-notes">Notes</label><textarea id="pf-notes" name="notes">' + esc(v.notes) + '</textarea>' +
      '<div class="form-error" id="pf-err"></div><div class="row mt"><button class="btn btn-gold" type="submit">' + (p ? 'Save changes' : 'Add project') + '</button>' +
      '<button class="btn btn-ghost" type="button" data-close>Cancel</button></div></form>');
    qs(document, '#projForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var f = new FormData(e.target);
      var title = String(f.get('title') || '').trim();
      if (!title) { qs(document, '#pf-err').textContent = 'A title is required.'; return; }
      var prog = Math.max(0, Math.min(100, parseInt(f.get('progress'), 10) || 0));
      var data = { title: title, description: String(f.get('description') || ''), status: f.get('status'), agentId: f.get('agentId'), progress: prog, nextStep: String(f.get('nextStep') || ''), notes: String(f.get('notes') || ''), updatedAt: S.nowISO() };
      if (p) { Object.assign(p, data); S.log('project', 'Updated project: ' + title); }
      else { data.id = S.uid(); data.createdAt = S.nowISO(); st().projects.unshift(data); S.log('project', 'Created project: ' + title); }
      S.save(); window.UI.closeModal(); window.UI.toast('Project saved.'); rerender();
    });
  }

  /* ================= DASHBOARD ================= */
  function missionHTML(m, compact) {
    var proj = m.projectId ? projectTitle(m.projectId) : '';
    return '<div class="item"><div style="flex:1;min-width:0">' +
      '<div class="item-title">' + esc(m.title) + '</div>' +
      (compact ? '' : '<div class="small">' + esc(m.detail) + '</div>') +
      '<div class="row mt-sm">' + statusBadge(m.status) + countdownChip(m.date) +
      (m.gate ? '<span class="badge badge-gold">Gate: ' + esc(m.gate) + '</span>' : '') +
      (proj ? '<span class="badge">' + esc(proj) + '</span>' : '') + '</div>' +
      (m.link ? '<div class="mt-sm"><a class="btn btn-teal btn-sm" href="' + esc(m.link) + '" target="_blank" rel="noopener">' + esc(m.linkLabel || 'Open link') + '</a></div>' : '') +
      '</div>' +
      (compact ? '' : '<div class="row"><button class="btn btn-ghost btn-sm" data-mission-status="' + m.id + '">Status</button></div>') +
      '</div>';
  }
  function wireMissions(el, rerender) {
    on(el, '[data-mission-status]', 'click', function (e, n) {
      var m = st().missions.filter(function (x) { return x.id === n.getAttribute('data-mission-status'); })[0];
      if (!m) return;
      var order = ['Pending', 'Done', 'Deferred'];
      m.status = order[(order.indexOf(m.status) + 1) % order.length];
      S.save(); S.log('mission', 'Mission "' + m.title + '" marked ' + m.status + '.');
      window.UI.toast('Mission marked ' + m.status + '.'); rerender();
    });
  }

  function viewDashboard(el) {
    var s = st(), today = S.todayISO();
    var dueToday = s.tasks.filter(function (t) { return t.status !== 'Done' && t.due && t.due <= today; });
    var activeProjects = s.projects.filter(function (p) { return p.status === 'Active'; }).length;
    var pc = pendingCounts();
    var todaysMissions = s.missions.filter(function (m) { return m.date === today; });
    var upcoming = s.missions.filter(function (m) { return m.date > today && m.status === 'Pending'; }).sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    var focusMissions = todaysMissions.length ? todaysMissions : upcoming.slice(0, 3);
    var hour = new Date().getHours();
    var greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
    var greetName = (s.settings.greetingName || '').trim();
    var heading = greetName ? greet + ', ' + esc(greetName) : 'Welcome';

    el.innerHTML =
      '<h1>' + heading + '</h1>' +
      '<p class="muted">' + esc(S.fmtDate(today)) + ' · Your headquarters is ready. <span class="badge badge-ok">Working now (on-device)</span></p>' +

      '<div class="card forest goldline mt"><div class="row-between"><h2 style="margin:0">Today\'s missions</h2>' +
      '<button class="btn btn-ghost btn-sm" data-nav="today">Open Today</button></div>' +
      (todaysMissions.length ? '' : '<p class="small">No missions dated today — showing your next upcoming missions. Example missions stay visible in the Today view under their dates — replace them with your real ones.</p>') +
      '<div class="list mt-sm">' + (focusMissions.length ? focusMissions.map(function (m) { return missionHTML(m, true); }).join('') : '<div class="empty">No missions yet. Add one in the Today view.</div>') + '</div></div>' +

      '<div class="grid grid-stats mt">' +
      '<div class="card"><div class="stat-num gold">' + dueToday.length + '</div><div class="stat-label">Tasks due today / overdue</div></div>' +
      '<div class="card"><div class="stat-num">' + activeProjects + '</div><div class="stat-label">Active projects</div></div>' +
      '<div class="card"><div class="stat-num">' + s.prompts.length + '</div><div class="stat-label">Saved prompts</div></div>' +
      '<div class="card"><div class="stat-num gold">' + (pc.memory + pc.approvals) + '</div><div class="stat-label">Decisions waiting (' + pc.approvals + ' approvals · ' + pc.memory + ' memories)</div></div></div>' +

      '<div class="row mt"><button class="btn btn-gold" data-nav="brain">New command</button>' +
      '<button class="btn" id="dashAddTask">Add task</button>' +
      '<button class="btn" id="dashAddProject">Add project</button>' +
      '<button class="btn btn-teal" id="dashChatGPT">Open ChatGPT</button></div>' +

      '<div class="bento mt"><div class="card"><div class="row-between"><h2 style="margin:0">Due now</h2><button class="btn btn-ghost btn-sm" data-nav="tasks">All tasks</button></div>' +
      '<div class="list mt-sm">' + (dueToday.length ? dueToday.slice(0, 5).map(taskItemHTML).join('') : '<div class="empty">Nothing due. Enjoy the clear runway — or start a new command.</div>') + '</div></div>' +
      '<div class="card"><h2 style="margin-top:0">Recent activity</h2>' +
      (s.activity.length ? s.activity.slice(0, 6).map(function (a) {
        return '<div class="activity-item"><span class="activity-time">' + esc(S.fmtTime(a.ts)) + '</span><span>' + esc(a.message) + '</span></div>';
      }).join('') : '<p class="muted">No activity yet.</p>') +
      '<button class="btn btn-ghost btn-sm mt-sm" data-nav="activity">Full history</button></div></div>' +

      '<h2>Your eight specialists</h2><div class="grid grid-agents">' +
      window.Agents.list.map(function (a) {
        return '<button class="card agent-card" data-agent-open="' + a.id + '"><span class="agent-icon">' + a.icon + '</span>' +
          '<div class="item-title mt-sm">' + esc(a.name) + '</div><div class="small">' + esc(a.tagline) + '</div></button>';
      }).join('') + '</div>' +
      '<p class="small mt">Agents are prompt-based assistants in this version: they organize work and write expert prompts on your device. Execution happens in ChatGPT or with Muse — see Settings for the optional API path.</p>';

    window.App.wireNav(el);
    on(el, '[data-agent-open]', 'click', function (e, n) { window.App.go('agent/' + n.getAttribute('data-agent-open')); });
    qs(el, '#dashAddTask').addEventListener('click', function () { taskForm(null, function () { viewDashboard(el); }); });
    qs(el, '#dashAddProject').addEventListener('click', function () { projectForm(null, function () { viewDashboard(el); }); });
    qs(el, '#dashChatGPT').addEventListener('click', function () { window.open('https://chatgpt.com/', '_blank', 'noopener'); S.log('handoff', 'Opened ChatGPT from dashboard.'); });
    wireTaskItems(el, function () { viewDashboard(el); });
  }

  /* ================= TODAY ================= */
  function viewToday(el) {
    var s = st(), today = S.todayISO();
    var byDate = {};
    s.missions.slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; }).forEach(function (m) {
      byDate[m.date] = byDate[m.date] || []; byDate[m.date].push(m);
    });
    var dates = Object.keys(byDate).sort();
    // Today first, then future, then past
    dates.sort(function (a, b) {
      var rank = function (d) { return d === today ? 0 : d > today ? 1 : 2; };
      return rank(a) - rank(b) || (a < b ? -1 : 1);
    });
    el.innerHTML = '<h1>Today</h1><p class="muted">' + esc(S.fmtDate(today)) + ' · Date-aware missions with gates. Approving or completing here records your decision — sends and publishing still happen through you or Muse.</p>' +
      '<div class="row mt"><button class="btn btn-gold" id="addMission">Add mission</button><button class="btn" data-nav="approvals">Open Approvals</button></div>' +
      (dates.length ? dates.map(function (d) {
        return '<h2>' + esc(S.fmtDate(d)) + ' ' + countdownChip(d) + '</h2><div class="list">' +
          byDate[d].map(function (m) { return missionHTML(m, false); }).join('') + '</div>';
      }).join('') : '<div class="empty mt">No missions yet. Add your first mission for today.</div>');
    window.App.wireNav(el);
    wireMissions(el, function () { viewToday(el); });
    qs(el, '#addMission').addEventListener('click', function () {
      window.UI.openModal('Add mission',
        '<form id="missionForm"><label for="mf-title">Title</label><input id="mf-title" name="title" type="text" required>' +
        '<label for="mf-detail">Detail</label><textarea id="mf-detail" name="detail"></textarea>' +
        '<div class="form-grid"><div><label for="mf-date">Date</label><input id="mf-date" name="date" type="date" value="' + today + '"></div>' +
        '<div><label for="mf-gate">Gate badge <span class="hint">(optional)</span></label><input id="mf-gate" name="gate" type="text" placeholder="e.g. Re-verify live"></div>' +
        '<div class="full"><label for="mf-proj">Project</label><select id="mf-proj" name="projectId">' + projectOptions('', true) + '</select></div></div>' +
        '<div class="form-error" id="mf-err"></div><div class="row mt"><button class="btn btn-gold" type="submit">Add mission</button><button class="btn btn-ghost" type="button" data-close>Cancel</button></div></form>');
      qs(document, '#missionForm').addEventListener('submit', function (e) {
        e.preventDefault();
        var f = new FormData(e.target);
        var title = String(f.get('title') || '').trim();
        if (!title) { qs(document, '#mf-err').textContent = 'A title is required.'; return; }
        st().missions.push({ id: S.uid(), date: f.get('date') || today, title: title, detail: String(f.get('detail') || ''), projectId: f.get('projectId') || '', status: 'Pending', gate: String(f.get('gate') || ''), link: '', linkLabel: '' });
        S.save(); S.log('mission', 'Added mission: ' + title);
        window.UI.closeModal(); window.UI.toast('Mission added.'); viewToday(el);
      });
    });
  }

  /* ================= APPROVALS ================= */
  function viewApprovals(el) {
    var s = st();
    var pending = s.approvals.filter(function (a) { return a.status === 'Pending'; });
    var decided = s.approvals.filter(function (a) { return a.status !== 'Pending'; });
    function itemHTML(a) {
      var isPending = a.status === 'Pending';
      return '<div class="card"><div class="row-between"><div class="item-title">' + esc(a.title) + '</div>' + statusBadge(a.status) + '</div>' +
        '<p class="small">' + esc(a.context) + '</p>' +
        '<div class="row">' + (a.gate ? '<span class="badge badge-gold">Gate: ' + esc(a.gate) + '</span>' : '') +
        '<span class="badge">Requested ' + esc(S.fmtTime(a.createdAt)) + '</span>' +
        (a.decidedAt ? '<span class="badge">Decided ' + esc(S.fmtTime(a.decidedAt)) + '</span>' : '') + '</div>' +
        (a.link ? '<div class="mt-sm"><a class="btn btn-teal btn-sm" href="' + esc(a.link) + '" target="_blank" rel="noopener">' + esc(a.linkLabel || 'Open link') + '</a></div>' : '') +
        (a.note ? '<p class="small mt-sm"><strong>Your note:</strong> ' + esc(a.note) + '</p>' : '') +
        (isPending ?
          '<label for="note-' + a.id + '">Note <span class="hint">(optional)</span></label><input id="note-' + a.id + '" type="text" placeholder="Add a note with your decision">' +
          '<div class="row mt-sm"><button class="btn btn-gold btn-sm" data-decide="Approved" data-id="' + a.id + '">Approve</button>' +
          '<button class="btn btn-danger btn-sm" data-decide="Rejected" data-id="' + a.id + '">Reject</button>' +
          '<button class="btn btn-sm" data-decide="Needs changes" data-id="' + a.id + '">Needs changes</button></div>'
          : '<div class="row mt-sm"><button class="btn btn-ghost btn-sm" data-reopen="' + a.id + '">Reopen</button><button class="btn btn-danger btn-sm" data-approval-del="' + a.id + '">Delete</button></div>') +
        '</div>';
    }
    el.innerHTML = '<h1>Approvals</h1><p class="muted">Your decision inbox. Nothing moves without your word.</p>' +
      '<div class="notice mt"><strong>Honesty rule:</strong> Approving here only records your decision. Nothing is sent or published by this app — sends happen only after your approval, through you or Muse.</div>' +
      '<div class="row mt"><button class="btn btn-gold" id="addApproval">Add approval request</button></div>' +
      '<h2>Waiting for your decision (' + pending.length + ')</h2>' +
      '<div class="list">' + (pending.length ? pending.map(itemHTML).join('') : '<div class="empty">All clear — no decisions waiting.</div>') + '</div>' +
      '<h2>Decided</h2><div class="list">' + (decided.length ? decided.map(itemHTML).join('') : '<div class="empty">No decisions recorded yet.</div>') + '</div>';

    on(el, '[data-decide]', 'click', function (e, n) {
      var id = n.getAttribute('data-id'), decision = n.getAttribute('data-decide');
      var a = st().approvals.filter(function (x) { return x.id === id; })[0];
      if (!a) return;
      var noteEl = qs(el, '#note-' + id);
      a.status = decision; a.note = noteEl ? noteEl.value.trim() : ''; a.decidedAt = S.nowISO();
      S.save(); S.log('approval', 'Approval "' + a.title + '" → ' + decision + (a.note ? ' (' + a.note + ')' : '') + '. Recorded only — nothing sent.');
      window.UI.toast('Decision recorded: ' + decision + '. Nothing was sent or published.');
      viewApprovals(el);
    });
    on(el, '[data-reopen]', 'click', function (e, n) {
      var a = st().approvals.filter(function (x) { return x.id === n.getAttribute('data-reopen'); })[0];
      if (a) { a.status = 'Pending'; a.decidedAt = ''; S.save(); S.log('approval', 'Reopened approval: ' + a.title); viewApprovals(el); }
    });
    on(el, '[data-approval-del]', 'click', function (e, n) {
      var id = n.getAttribute('data-approval-del');
      window.UI.confirm('Delete this approval record?', 'The decision record will be removed.').then(function (ok) {
        if (!ok) return;
        st().approvals = st().approvals.filter(function (x) { return x.id !== id; });
        S.save(); viewApprovals(el);
      });
    });
    qs(el, '#addApproval').addEventListener('click', function () {
      window.UI.openModal('Add approval request',
        '<form id="approvalForm"><label for="af-title">What needs your decision?</label><input id="af-title" name="title" type="text" required>' +
        '<label for="af-context">Context</label><textarea id="af-context" name="context" placeholder="Exact text, recipient, cost — whatever the decision needs"></textarea>' +
        '<label for="af-gate">Gate <span class="hint">(optional)</span></label><input id="af-gate" name="gate" type="text">' +
        '<div class="form-error" id="af-err"></div><div class="row mt"><button class="btn btn-gold" type="submit">Add to queue</button><button class="btn btn-ghost" type="button" data-close>Cancel</button></div></form>');
      qs(document, '#approvalForm').addEventListener('submit', function (e) {
        e.preventDefault();
        var f = new FormData(e.target);
        var title = String(f.get('title') || '').trim();
        if (!title) { qs(document, '#af-err').textContent = 'A title is required.'; return; }
        st().approvals.unshift({ id: S.uid(), title: title, context: String(f.get('context') || ''), status: 'Pending', note: '', createdAt: S.nowISO(), decidedAt: '', link: '', linkLabel: '', gate: String(f.get('gate') || '') });
        S.save(); S.log('approval', 'Added approval request: ' + title);
        window.UI.closeModal(); window.UI.toast('Added to your decision queue.'); viewApprovals(el);
      });
    });
  }

  /* ================= MONEY PILOT ================= */
  function verdictBadge(kind, text) {
    var cls = kind === 'pass' ? 'badge-ok' : kind === 'warn' ? 'badge-gold' : 'badge-danger';
    return '<span class="badge ' + cls + '">' + esc(text) + '</span>';
  }
  function amt(n) { return (Math.round(n * 100) / 100).toLocaleString(undefined, { maximumFractionDigits: 2 }); }

  function viewMoney(el) {
    var s = st();
    var th = s.money.thresholds;
    var pr = s.money.product, eq = s.money.equipment;
    el.innerHTML = '<h1>Money Pilot</h1><p class="muted">Check the margin before you buy, price, or spend. Thresholds are yours — edit them and they save automatically.</p>' +

      '<div class="card mt"><h2 style="margin-top:0">Your thresholds</h2>' +
      '<div class="form-grid"><div><label for="th-product">Product rule: buy under … % of sell</label><input id="th-product" type="number" min="1" max="99" step="1" value="' + esc(th.productPct) + '"></div>' +
      '<div><label for="th-equipment">Equipment rule: buy at or under … % of sell</label><input id="th-equipment" type="number" min="1" max="99" step="1" value="' + esc(th.equipmentPct) + '"></div>' +
      '<div><label for="th-reserve">Reserve to set aside per equipment sale</label><input id="th-reserve" type="number" min="0" step="1" value="' + esc(th.reserve) + '"></div></div>' +
      '<p class="small">Defaults are worked examples (50% / 65%). Set your own rules — the checkers below use them live.</p></div>' +

      '<div class="card mt"><h2 style="margin-top:0">Product margin checker</h2>' +
      '<p class="small">For products you resell (including cash-on-delivery). Expected margin accounts for returns: (sell − buy − delivery) × (1 − return%) − delivery × return%.</p>' +
      '<div class="form-grid"><div><label for="pr-sell">Sell price</label><input id="pr-sell" type="number" min="0" step="1" value="200"></div>' +
      '<div><label for="pr-buy">Buy price</label><input id="pr-buy" type="number" min="0" step="1" value="80"></div>' +
      '<div><label for="pr-delivery">Delivery fee</label><input id="pr-delivery" type="number" min="0" step="1" value="20"></div>' +
      '<div><label for="pr-return">Return risk %</label><input id="pr-return" type="number" min="0" max="100" step="1" value="10"></div></div>' +
      '<div id="pr-out" class="mt"></div>' +
      '<div class="row mt-sm"><button class="btn btn-gold btn-sm" id="pr-save">Save this check</button></div>' +
      '<h3>Product cards</h3><div class="list">' + pr.cards.map(function (p) {
        return '<div class="item"><div style="flex:1"><div class="item-title">' + esc(p.name) + '</div>' +
          '<div class="small">Sell ' + amt(p.sell) + ' · target buy ' + amt(p.targetBuyMin) + '–' + amt(p.targetBuyMax) + ' · walk away above ' + amt(p.walkAway) + '</div></div>' +
          '<div class="row"><button class="btn btn-ghost btn-sm" data-pr-load="' + p.id + '">Load</button><button class="btn btn-ghost btn-sm" data-pr-edit="' + p.id + '">Edit</button><button class="btn btn-danger btn-sm" data-pr-del="' + p.id + '">Delete</button></div></div>';
      }).join('') + '</div>' +
      '<div class="row mt-sm"><button class="btn btn-sm" id="pr-add">Add product card</button></div>' +
      '<div class="notice teal mt"><strong>Good practice:</strong> test samples yourself before selling · set a stop-loss for ad tests (stop spending if no confirmed orders) · confirm every order before shipping.</div></div>' +

      '<div class="card mt"><h2 style="margin-top:0">Equipment resale checker</h2>' +
      '<p class="small">For equipment you buy, refurbish or resell. Profit after reserve subtracts your reserve amount above.</p>' +
      '<div class="form-grid"><div><label for="eq-buy">Buy price</label><input id="eq-buy" type="number" min="0" step="1" value="1800"></div>' +
      '<div><label for="eq-sell">Target sell price</label><input id="eq-sell" type="number" min="0" step="1" value="3000"></div></div>' +
      '<div id="eq-out" class="mt"></div>' +
      '<div class="row mt-sm"><button class="btn btn-gold btn-sm" id="eq-save">Save this check</button></div>' +
      '<h3>Equipment cards</h3><div class="list">' + eq.cards.map(function (u) {
        return '<div class="item"><div style="flex:1"><div class="item-title">' + esc(u.name) + '</div>' +
          '<div class="small">Buy ≤ ' + amt(u.buyMax) + ' · sell ' + amt(u.sellMin) + '–' + amt(u.sellMax) + '</div></div>' +
          '<div class="row"><button class="btn btn-ghost btn-sm" data-eq-load="' + u.id + '">Load</button><button class="btn btn-ghost btn-sm" data-eq-edit="' + u.id + '">Edit</button><button class="btn btn-danger btn-sm" data-eq-del="' + u.id + '">Delete</button></div></div>';
      }).join('') + '</div>' +
      '<div class="row mt-sm"><button class="btn btn-sm" id="eq-add">Add equipment card</button></div>' +
      '<div class="notice teal mt"><strong>Good practice:</strong> keep a cash buffer after buying · set aside a warranty/repair reserve per unit · test every unit before listing it.</div></div>' +

      '<div class="card mt"><h2 style="margin-top:0">Saved checks</h2><div id="money-checks">' +
      moneyChecksHTML() + '</div></div>';

    function moneyChecksHTML() {
      var all = [];
      pr.checks.forEach(function (c) { all.push({ kind: 'Product', c: c }); });
      eq.checks.forEach(function (c) { all.push({ kind: 'Equipment', c: c }); });
      all.sort(function (a, b) { return a.c.ts < b.c.ts ? 1 : -1; });
      if (!all.length) return '<div class="empty">No saved checks yet. Run a checker above and tap “Save this check”.</div>';
      return all.slice(0, 12).map(function (x) {
        return '<div class="activity-item"><span class="activity-time">' + esc(S.fmtTime(x.c.ts)) + '</span><span><strong>' + esc(x.kind) + ':</strong> ' + esc(x.c.summary) + '</span></div>';
      }).join('');
    }
    function refreshChecks() { qs(el, '#money-checks').innerHTML = moneyChecksHTML(); }

    function prCompute() {
      var sell = parseFloat(qs(el, '#pr-sell').value) || 0;
      var buy = parseFloat(qs(el, '#pr-buy').value) || 0;
      var delivery = parseFloat(qs(el, '#pr-delivery').value) || 0;
      var r = (parseFloat(qs(el, '#pr-return').value) || 0) / 100;
      var thr = th.productPct;
      var gross = sell - buy - delivery;
      var expected = gross * (1 - r) - delivery * r;
      var marginPct = sell > 0 ? (expected / sell) * 100 : 0;
      var buyPct = sell > 0 ? (buy / sell) * 100 : 0;
      var verdict, kind;
      if (sell <= 0) { verdict = 'Enter a sell price'; kind = 'warn'; }
      else if (buyPct < thr && expected > 0) { verdict = 'PASS — buy under ' + thr + '% of sell, margin positive'; kind = 'pass'; }
      else if (buyPct < thr + 10 && expected > 0) { verdict = 'WARN — buy is just over your ' + thr + '% rule; negotiate down'; kind = 'warn'; }
      else { verdict = 'FAIL — breaks your ' + thr + '% rule or margin is not positive'; kind = 'fail'; }
      qs(el, '#pr-out').innerHTML =
        '<div class="row">' + verdictBadge(kind, verdict) + '</div>' +
        '<dl class="kv mt-sm"><dt>Gross margin</dt><dd>' + amt(gross) + '</dd>' +
        '<dt>Expected margin</dt><dd>' + amt(expected) + ' (' + marginPct.toFixed(1) + '% of sell)</dd>' +
        '<dt>Buy as % of sell</dt><dd>' + buyPct.toFixed(1) + '% (rule: under ' + thr + '%)</dd>' +
        '<dt>Max buy (' + thr + '%)</dt><dd>' + amt(sell * thr / 100) + '</dd></dl>';
      return { sell: sell, buy: buy, delivery: delivery, returnPct: r * 100, gross: gross, expected: expected, marginPct: marginPct, buyPct: buyPct, verdict: verdict };
    }
    function eqCompute() {
      var buy = parseFloat(qs(el, '#eq-buy').value) || 0;
      var sell = parseFloat(qs(el, '#eq-sell').value) || 0;
      var thr = th.equipmentPct;
      var profit = sell - buy;
      var pct = sell > 0 ? (buy / sell) * 100 : 0;
      var afterReserve = profit - (th.reserve || 0);
      var verdict, kind;
      if (sell <= 0) { verdict = 'Enter a sell price'; kind = 'warn'; }
      else if (pct <= thr && afterReserve > 0) { verdict = 'PASS — buy ≤ ' + thr + '% of sell, profit survives your reserve'; kind = 'pass'; }
      else if (pct <= thr + 10 && profit > 0) { verdict = 'WARN — above your ' + thr + '% rule; only if condition is excellent'; kind = 'warn'; }
      else { verdict = 'FAIL — breaks your ' + thr + '% rule; walk away or renegotiate'; kind = 'fail'; }
      qs(el, '#eq-out').innerHTML =
        '<div class="row">' + verdictBadge(kind, verdict) + '</div>' +
        '<dl class="kv mt-sm"><dt>Profit</dt><dd>' + amt(profit) + '</dd>' +
        '<dt>Buy as % of sell</dt><dd>' + pct.toFixed(1) + '% (rule: ≤ ' + thr + '%)</dd>' +
        '<dt>After reserve</dt><dd>' + amt(afterReserve) + ' (reserve ' + amt(th.reserve || 0) + ')</dd>' +
        '<dt>Max buy (' + thr + '%)</dt><dd>' + amt(sell * thr / 100) + '</dd></dl>';
      return { buy: buy, sell: sell, profit: profit, pct: pct, afterReserve: afterReserve, verdict: verdict };
    }
    ['#pr-sell', '#pr-buy', '#pr-delivery', '#pr-return'].forEach(function (sel) { qs(el, sel).addEventListener('input', prCompute); });
    ['#eq-buy', '#eq-sell'].forEach(function (sel) { qs(el, sel).addEventListener('input', eqCompute); });
    qs(el, '#th-product').addEventListener('input', function (e) { th.productPct = Math.max(1, Math.min(99, parseFloat(e.target.value) || 50)); S.save(); prCompute(); });
    qs(el, '#th-equipment').addEventListener('input', function (e) { th.equipmentPct = Math.max(1, Math.min(99, parseFloat(e.target.value) || 65)); S.save(); eqCompute(); });
    qs(el, '#th-reserve').addEventListener('input', function (e) { th.reserve = Math.max(0, parseFloat(e.target.value) || 0); S.save(); eqCompute(); });
    prCompute(); eqCompute();

    qs(el, '#pr-save').addEventListener('click', function () {
      var r = prCompute();
      pr.checks.unshift({ id: S.uid(), ts: S.nowISO(), summary: 'sell ' + amt(r.sell) + ', buy ' + amt(r.buy) + ' (' + r.buyPct.toFixed(1) + '%), expected margin ' + amt(r.expected) + ' — ' + r.verdict });
      S.save(); S.log('money', 'Product check saved: sell ' + amt(r.sell) + ', buy ' + amt(r.buy) + ' → ' + r.verdict);
      window.UI.toast('Product check saved.'); refreshChecks();
    });
    qs(el, '#eq-save').addEventListener('click', function () {
      var r = eqCompute();
      eq.checks.unshift({ id: S.uid(), ts: S.nowISO(), summary: 'buy ' + amt(r.buy) + ', sell ' + amt(r.sell) + ' (' + r.pct.toFixed(1) + '%), profit ' + amt(r.profit) + ', after reserve ' + amt(r.afterReserve) + ' — ' + r.verdict });
      S.save(); S.log('money', 'Equipment check saved: buy ' + amt(r.buy) + ', sell ' + amt(r.sell) + ' → ' + r.verdict);
      window.UI.toast('Equipment check saved.'); refreshChecks();
    });

    on(el, '[data-pr-load]', 'click', function (e, n) {
      var p = pr.cards.filter(function (x) { return x.id === n.getAttribute('data-pr-load'); })[0];
      if (!p) return;
      qs(el, '#pr-sell').value = p.sell; qs(el, '#pr-buy').value = p.targetBuyMax;
      prCompute(); window.UI.toast('Loaded "' + p.name + '" at its max target buy. Walk away above ' + amt(p.walkAway) + '.');
    });
    on(el, '[data-eq-load]', 'click', function (e, n) {
      var u = eq.cards.filter(function (x) { return x.id === n.getAttribute('data-eq-load'); })[0];
      if (!u) return;
      qs(el, '#eq-buy').value = u.buyMax; qs(el, '#eq-sell').value = Math.round((u.sellMin + u.sellMax) / 2);
      eqCompute(); window.UI.toast('Loaded "' + u.name + '" at max buy and mid sell price.');
    });
    on(el, '[data-pr-del]', 'click', function (e, n) {
      var id = n.getAttribute('data-pr-del');
      window.UI.confirm('Delete this product card?', '').then(function (ok) {
        if (!ok) return;
        pr.cards = pr.cards.filter(function (x) { return x.id !== id; }); S.save(); viewMoney(el);
      });
    });
    on(el, '[data-eq-del]', 'click', function (e, n) {
      var id = n.getAttribute('data-eq-del');
      window.UI.confirm('Delete this equipment card?', '').then(function (ok) {
        if (!ok) return;
        eq.cards = eq.cards.filter(function (x) { return x.id !== id; }); S.save(); viewMoney(el);
      });
    });
    function productForm(p) {
      var v = p || { name: '', sell: 0, targetBuyMin: 0, targetBuyMax: 0, walkAway: 0 };
      window.UI.openModal(p ? 'Edit product card' : 'Add product card',
        '<form id="prForm"><label for="prf-name">Product name</label><input id="prf-name" name="name" type="text" required value="' + esc(v.name) + '">' +
        '<div class="form-grid"><div><label for="prf-sell">Sell price</label><input id="prf-sell" name="sell" type="number" min="0" value="' + esc(v.sell) + '"></div>' +
        '<div><label for="prf-walk">Walk away above</label><input id="prf-walk" name="walkAway" type="number" min="0" value="' + esc(v.walkAway) + '"></div>' +
        '<div><label for="prf-min">Target buy min</label><input id="prf-min" name="targetBuyMin" type="number" min="0" value="' + esc(v.targetBuyMin) + '"></div>' +
        '<div><label for="prf-max">Target buy max</label><input id="prf-max" name="targetBuyMax" type="number" min="0" value="' + esc(v.targetBuyMax) + '"></div></div>' +
        '<div class="row mt"><button class="btn btn-gold" type="submit">Save card</button><button class="btn btn-ghost" type="button" data-close>Cancel</button></div></form>');
      qs(document, '#prForm').addEventListener('submit', function (e) {
        e.preventDefault();
        var f = new FormData(e.target);
        var data = { name: String(f.get('name') || '').trim(), sell: parseFloat(f.get('sell')) || 0, walkAway: parseFloat(f.get('walkAway')) || 0, targetBuyMin: parseFloat(f.get('targetBuyMin')) || 0, targetBuyMax: parseFloat(f.get('targetBuyMax')) || 0 };
        if (!data.name) return;
        if (p) Object.assign(p, data); else { data.id = S.uid(); pr.cards.push(data); }
        S.save(); S.log('money', (p ? 'Updated' : 'Added') + ' product card: ' + data.name);
        window.UI.closeModal(); viewMoney(el);
      });
    }
    function equipmentForm(u) {
      var v = u || { name: '', buyMax: 0, sellMin: 0, sellMax: 0 };
      window.UI.openModal(u ? 'Edit equipment card' : 'Add equipment card',
        '<form id="eqForm"><label for="eqf-name">Equipment name</label><input id="eqf-name" name="name" type="text" required value="' + esc(v.name) + '">' +
        '<div class="form-grid"><div><label for="eqf-buy">Buy max</label><input id="eqf-buy" name="buyMax" type="number" min="0" value="' + esc(v.buyMax) + '"></div>' +
        '<div><label for="eqf-min">Sell min</label><input id="eqf-min" name="sellMin" type="number" min="0" value="' + esc(v.sellMin) + '"></div>' +
        '<div><label for="eqf-max">Sell max</label><input id="eqf-max" name="sellMax" type="number" min="0" value="' + esc(v.sellMax) + '"></div></div>' +
        '<div class="row mt"><button class="btn btn-gold" type="submit">Save card</button><button class="btn btn-ghost" type="button" data-close>Cancel</button></div></form>');
      qs(document, '#eqForm').addEventListener('submit', function (e) {
        e.preventDefault();
        var f = new FormData(e.target);
        var data = { name: String(f.get('name') || '').trim(), buyMax: parseFloat(f.get('buyMax')) || 0, sellMin: parseFloat(f.get('sellMin')) || 0, sellMax: parseFloat(f.get('sellMax')) || 0 };
        if (!data.name) return;
        if (u) Object.assign(u, data); else { data.id = S.uid(); eq.cards.push(data); }
        S.save(); S.log('money', (u ? 'Updated' : 'Added') + ' equipment card: ' + data.name);
        window.UI.closeModal(); viewMoney(el);
      });
    }
    qs(el, '#pr-add').addEventListener('click', function () { productForm(null); });
    qs(el, '#eq-add').addEventListener('click', function () { equipmentForm(null); });
    on(el, '[data-pr-edit]', 'click', function (e, n) { productForm(pr.cards.filter(function (x) { return x.id === n.getAttribute('data-pr-edit'); })[0]); });
    on(el, '[data-eq-edit]', 'click', function (e, n) { equipmentForm(eq.cards.filter(function (x) { return x.id === n.getAttribute('data-eq-edit'); })[0]); });
  }

  /* ================= CENTRAL BRAIN CHAT ================= */
  var brainState = { sessionId: null, mode: 'auto', selected: ['business'] };

  function currentSession() {
    var s = st();
    var sess = s.chats.filter(function (c) { return c.id === brainState.sessionId; })[0];
    if (!sess) {
      sess = s.chats[0] || null;
      brainState.sessionId = sess ? sess.id : null;
    }
    return sess;
  }
  function newSession() {
    var sess = { id: S.uid(), title: 'New session', createdAt: S.nowISO(), entries: [] };
    st().chats.unshift(sess); brainState.sessionId = sess.id; S.save();
    return sess;
  }

  function promptBlockHTML(entryId, p, idx) {
    return '<div class="mt"><div class="row-between"><strong>' + esc(p.agentName) + ' — expert prompt</strong>' +
      '<span class="badge badge-teal">Works via ChatGPT handoff</span></div>' +
      '<pre class="prompt">' + esc(p.prompt) + '</pre>' +
      '<div class="row"><button class="btn btn-gold btn-sm" data-p-copy="' + entryId + ':' + idx + '">Copy</button>' +
      '<button class="btn btn-teal btn-sm" data-p-open="' + entryId + ':' + idx + '">Open ChatGPT</button>' +
      '<button class="btn btn-sm" data-p-save="' + entryId + ':' + idx + '">Save to library</button></div></div>';
  }

  function entryHTML(entry) {
    var assign = entry.assignments.map(function (a) {
      var ag = window.Agents.byId(a.agentId);
      return '<div class="assign"><span class="agent-icon">' + ag.icon + '</span><div><strong>' + esc(a.agentName) + '</strong><div class="small">' + esc(a.reason) + '</div></div></div>';
    }).join('');
    var subs = entry.subtasks.map(function (t) {
      return '<li><strong>' + esc(t.agentName) + ':</strong> ' + esc(t.text) + '</li>';
    }).join('');
    var plan = entry.plan.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('');
    return '<div class="msg user"><div class="who">You</div>' + esc(entry.request) + '</div>' +
      '<div class="msg brain"><div class="who">Central Brain — local coordinator</div>' +
      '<p><strong>Understood objective:</strong> ' + esc(entry.objective) + '</p>' +
      '<h3>Agents assigned</h3>' + assign +
      '<h3>Subtask breakdown</h3><ul class="tight">' + subs + '</ul>' +
      '<h3>Consolidated action plan</h3><ol class="tight">' + plan + '</ol>' +
      entry.prompts.map(function (p, i) { return promptBlockHTML(entry.id, p, i); }).join('') +
      '<hr class="divider"><div class="row">' +
      '<button class="btn btn-sm" data-e-project="' + entry.id + '">Save plan as project</button>' +
      '<button class="btn btn-sm" data-e-tasks="' + entry.id + '">Add tasks from plan</button>' +
      '<button class="btn btn-sm" data-e-memory="' + entry.id + '">Propose memory</button>' +
      '<button class="btn btn-sm" data-e-research="' + entry.id + '">Save as research</button>' +
      '<button class="btn btn-sm" data-e-doc="' + entry.id + '">Save as document</button></div></div>';
  }

  function viewBrain(el) {
    var s = st();
    var sess = currentSession();
    if (!sess) sess = newSession();
    var prefill = window.App.prefill || '';
    window.App.prefill = '';

    el.innerHTML = '<h1>Central Brain</h1>' +
      '<div class="notice teal"><strong>Local coordinator</strong> — organizes and writes expert prompts on-device. It is not a connected AI model; execution happens in ChatGPT or via your optional API backend.</div>' +
      '<div class="card mt"><div class="row-between"><strong>Session:</strong> <span>' + esc(sess.title) + '</span>' +
      '<span class="row"><button class="btn btn-ghost btn-sm" id="brainNew">New session</button>' +
      '<button class="btn btn-ghost btn-sm" id="brainSessions">Sessions (' + s.chats.length + ')</button></span></div>' +
      '<label>Agent mode</label><div class="seg" role="radiogroup" aria-label="Agent mode">' +
      ['auto', 'single', 'multi'].map(function (m) {
        var label = m === 'auto' ? 'Auto-route (Brain chooses)' : m === 'single' ? 'Single agent' : 'Multi-agent';
        return '<button class="chip' + (brainState.mode === m ? ' active' : '') + '" data-mode="' + m + '">' + label + '</button>';
      }).join('') + '</div>' +
      '<div id="agentPick" class="' + (brainState.mode === 'auto' ? 'hidden' : '') + '"><label>Choose agent' + (brainState.mode === 'multi' ? 's' : '') + '</label><div class="seg">' +
      window.Agents.list.map(function (a) {
        return '<button class="chip' + (brainState.selected.indexOf(a.id) !== -1 ? ' active' : '') + '" data-agent-pick="' + a.id + '">' + esc(a.name) + '</button>';
      }).join('') + '</div></div>' +
      '<div class="chat-log" id="chatLog">' +
      (sess.entries.length ? sess.entries.map(entryHTML).join('') :
        '<div class="empty">Describe your goal in plain language. Example: “Help me get my first 3 clients for my agency this month.” The Brain will assign specialists and write their expert prompts.</div>') +
      '</div>' +
      '<div class="chat-inputbar"><textarea id="brainInput" aria-label="Your request" placeholder="What do you want to achieve?">' + esc(prefill) + '</textarea>' +
      '<button class="btn btn-gold" id="brainSend">Send</button></div>' +
      '<div class="form-error" id="brainErr"></div></div>';

    function findEntry(id) { return sess.entries.filter(function (x) { return x.id === id; })[0]; }
    function wireEntryButtons() {
      on(el, '[data-p-copy]', 'click', function (e, n) {
        var parts = n.getAttribute('data-p-copy').split(':');
        var entry = findEntry(parts[0]); if (!entry) return;
        copyText(entry.prompts[parseInt(parts[1], 10)].prompt, 'Prompt');
      });
      on(el, '[data-p-open]', 'click', function (e, n) {
        var parts = n.getAttribute('data-p-open').split(':');
        var entry = findEntry(parts[0]); if (!entry) return;
        openChatGPT(entry.prompts[parseInt(parts[1], 10)].prompt);
      });
      on(el, '[data-p-save]', 'click', function (e, n) {
        var parts = n.getAttribute('data-p-save').split(':');
        var entry = findEntry(parts[0]); if (!entry) return;
        var p = entry.prompts[parseInt(parts[1], 10)];
        st().prompts.unshift({ id: S.uid(), title: entry.objective.slice(0, 60), category: 'Saved from Brain', agentId: p.agentId, body: p.prompt, favorite: false, createdAt: S.nowISO() });
        S.save(); S.log('prompt', 'Saved a Brain prompt to the library (' + p.agentName + ').');
        window.UI.toast('Saved to Prompt Library.');
      });
      on(el, '[data-e-project]', 'click', function (e, n) {
        var entry = findEntry(n.getAttribute('data-e-project')); if (!entry) return;
        projectForm(null, function () { viewBrain(el); }, {
          title: entry.objective.slice(0, 70),
          description: entry.request,
          agentId: entry.assignments.filter(function (a) { return a.agentId !== 'brain'; })[0] ? entry.assignments.filter(function (a) { return a.agentId !== 'brain'; })[0].agentId : 'brain',
          nextStep: entry.plan[1] || entry.plan[0] || '',
          notes: 'Created from a Central Brain plan.\n\nAction plan:\n' + entry.plan.map(function (p, i) { return (i + 1) + '. ' + p; }).join('\n')
        });
      });
      on(el, '[data-e-tasks]', 'click', function (e, n) {
        var entry = findEntry(n.getAttribute('data-e-tasks')); if (!entry) return;
        entry.subtasks.forEach(function (t) {
          st().tasks.unshift({ id: S.uid(), title: t.text, notes: 'From Brain plan: ' + entry.objective, priority: 'Medium', status: 'To do', due: S.todayISO(), projectId: '', agentId: t.agentId, createdAt: S.nowISO(), updatedAt: S.nowISO() });
        });
        S.save(); S.log('task', 'Added ' + entry.subtasks.length + ' tasks from a Brain plan.');
        window.UI.toast(entry.subtasks.length + ' tasks added. Find them in Tasks.');
      });
      on(el, '[data-e-memory]', 'click', function (e, n) {
        var entry = findEntry(n.getAttribute('data-e-memory')); if (!entry) return;
        window.UI.openModal('Propose memory',
          '<form id="memPropForm"><label for="mp-text">Memory to propose</label><textarea id="mp-text" name="text">Goal: ' + esc(entry.objective) + '</textarea>' +
          '<label for="mp-cat">Category</label><select id="mp-cat" name="category">' +
          ['Personal preferences', 'Projects', 'Professional', 'Learning progress', 'Decisions', 'Reusable instructions'].map(function (c) { return '<option' + (c === 'Projects' ? ' selected' : '') + '>' + c + '</option>'; }).join('') + '</select>' +
          '<p class="small">It goes to your Pending Approval queue in Memory — nothing saves until you approve it there.</p>' +
          '<div class="row mt"><button class="btn btn-gold" type="submit">Send to approval queue</button><button class="btn btn-ghost" type="button" data-close>Cancel</button></div></form>');
        qs(document, '#memPropForm').addEventListener('submit', function (ev) {
          ev.preventDefault();
          var f = new FormData(ev.target);
          var text = String(f.get('text') || '').trim();
          if (!text) return;
          var status = st().settings.memoryApproval ? 'pending' : 'approved';
          st().memories.unshift({ id: S.uid(), category: f.get('category'), text: text, scope: 'Long-term', status: status, createdAt: S.nowISO() });
          S.save(); S.log('memory', 'Memory ' + (status === 'pending' ? 'proposed (pending approval)' : 'saved directly (approval off)') + ': ' + text.slice(0, 60));
          window.UI.closeModal();
          window.UI.toast(status === 'pending' ? 'Proposed — approve it in Memory.' : 'Memory saved.');
        });
      });
      on(el, '[data-e-research]', 'click', function (e, n) {
        var entry = findEntry(n.getAttribute('data-e-research')); if (!entry) return;
        st().research.unshift({ id: S.uid(), title: entry.objective.slice(0, 70), question: entry.request, findings: 'Brain plan:\n' + entry.plan.map(function (p, i) { return (i + 1) + '. ' + p; }).join('\n') + '\n\nSubtasks:\n' + entry.subtasks.map(function (t) { return '- [' + t.agentName + '] ' + t.text; }).join('\n'), sources: 'Central Brain local plan — add verified sources after executing the prompts.', agentId: 'research', date: S.todayISO(), createdAt: S.nowISO() });
        S.save(); S.log('research', 'Saved a Brain result as research: ' + entry.objective.slice(0, 50));
        window.UI.toast('Saved to Research History.');
      });
      on(el, '[data-e-doc]', 'click', function (e, n) {
        var entry = findEntry(n.getAttribute('data-e-doc')); if (!entry) return;
        st().documents.unshift({ id: S.uid(), type: 'Plan', title: entry.objective.slice(0, 70), body: 'Request: ' + entry.request + '\n\nObjective: ' + entry.objective + '\n\nAction plan:\n' + entry.plan.map(function (p, i) { return (i + 1) + '. ' + p; }).join('\n') + '\n\nExpert prompts:\n\n' + entry.prompts.map(function (p) { return '--- ' + p.agentName + ' ---\n' + p.prompt; }).join('\n\n'), projectId: '', agentId: 'brain', createdAt: S.nowISO(), updatedAt: S.nowISO() });
        S.save(); S.log('document', 'Saved a Brain plan as a document: ' + entry.objective.slice(0, 50));
        window.UI.toast('Saved to Documents.');
      });
    }
    wireEntryButtons();

    on(el, '[data-mode]', 'click', function (e, n) { brainState.mode = n.getAttribute('data-mode'); viewBrain(el); });
    on(el, '[data-agent-pick]', 'click', function (e, n) {
      var id = n.getAttribute('data-agent-pick');
      if (brainState.mode === 'single') brainState.selected = [id];
      else {
        var i = brainState.selected.indexOf(id);
        if (i === -1) brainState.selected.push(id); else brainState.selected.splice(i, 1);
      }
      viewBrain(el);
    });
    qs(el, '#brainNew').addEventListener('click', function () { newSession(); viewBrain(el); });
    qs(el, '#brainSessions').addEventListener('click', function () {
      window.UI.openModal('Chat sessions', '<div class="list">' + st().chats.map(function (c) {
        return '<div class="item"><div style="flex:1"><div class="item-title">' + esc(c.title) + '</div><div class="small">' + c.entries.length + ' exchanges · ' + esc(S.fmtTime(c.createdAt)) + '</div></div>' +
          '<div class="row"><button class="btn btn-ghost btn-sm" data-sess-open="' + c.id + '">Open</button><button class="btn btn-danger btn-sm" data-sess-del="' + c.id + '">Delete</button></div></div>';
      }).join('') + '</div>');
      on(document, '[data-sess-open]', 'click', function (e, n) { brainState.sessionId = n.getAttribute('data-sess-open'); window.UI.closeModal(); viewBrain(el); });
      on(document, '[data-sess-del]', 'click', function (e, n) {
        var id = n.getAttribute('data-sess-del');
        st().chats = st().chats.filter(function (c) { return c.id !== id; });
        if (brainState.sessionId === id) brainState.sessionId = null;
        S.save(); S.log('chat', 'Deleted a chat session.');
        window.UI.closeModal(); viewBrain(el);
      });
    });

    function send() {
      var input = qs(el, '#brainInput');
      var request = input.value.trim();
      if (!request) { qs(el, '#brainErr').textContent = 'Write your request first.'; return; }
      if (brainState.mode !== 'auto' && !brainState.selected.length) { qs(el, '#brainErr').textContent = 'Choose at least one agent, or switch to Auto-route.'; return; }
      var result = window.Brain.analyze(request, brainState.mode, brainState.selected, st().settings.language);
      var entry = {
        id: S.uid(), request: request, objective: result.objective,
        assignments: result.assignments.map(function (a) { return { agentId: a.agent.id, agentName: a.agent.name, reason: a.reason }; }),
        subtasks: result.subtasks, plan: result.plan, prompts: result.prompts, ts: S.nowISO()
      };
      sess.entries.push(entry);
      if (sess.entries.length === 1) sess.title = result.objective.slice(0, 50);
      S.save();
      S.log('brain', 'Brain coordinated a request (' + entry.assignments.map(function (a) { return a.agentName; }).join(', ') + '): ' + request.slice(0, 60));
      viewBrain(el);
      var log = qs(el, '#chatLog');
      if (log) log.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
    qs(el, '#brainSend').addEventListener('click', send);
    qs(el, '#brainInput').addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) send();
    });
  }

  /* ================= COMMAND LAUNCHER ================= */
  function viewLauncher(el) {
    var s = st();
    var generated = '';
    el.innerHTML = '<h1>Command Launcher</h1><p class="muted">Turn a rough request into a professional expert prompt. <span class="badge badge-teal">Works via ChatGPT handoff</span></p>' +
      '<div class="card mt"><form id="launchForm">' +
      '<label for="lf-request">Your request</label><textarea id="lf-request" class="big" placeholder="e.g. Create a marketing plan to get my first 10 clients">' + esc(window.App.launcherPrefill || '') + '</textarea>' +
      '<div class="form-grid"><div><label for="lf-mode">Agent selection</label><select id="lf-mode"><option value="auto">Central Brain chooses</option><option value="single">Single agent</option><option value="multi">Combine agents</option></select></div>' +
      '<div><label for="lf-lang">Prompt language</label><select id="lf-lang"><option value="en"' + (s.settings.language === 'en' ? ' selected' : '') + '>English</option><option value="fr"' + (s.settings.language === 'fr' ? ' selected' : '') + '>Français</option></select></div></div>' +
      '<div id="lf-agents" class="hidden"><label>Agents</label><div class="seg">' +
      window.Agents.list.map(function (a) { return '<button type="button" class="chip" data-lf-agent="' + a.id + '">' + esc(a.name) + '</button>'; }).join('') + '</div></div>' +
      '<div class="form-grid"><div><label for="lf-objective">Objective <span class="hint">(optional)</span></label><input id="lf-objective" type="text"></div>' +
      '<div><label for="lf-deliverable">Deliverable <span class="hint">(optional)</span></label><input id="lf-deliverable" type="text"></div>' +
      '<div><label for="lf-context">Context <span class="hint">(optional)</span></label><input id="lf-context" type="text"></div>' +
      '<div><label for="lf-resources">Resources <span class="hint">(optional)</span></label><input id="lf-resources" type="text"></div>' +
      '<div><label for="lf-constraints">Constraints <span class="hint">(optional)</span></label><input id="lf-constraints" type="text"></div>' +
      '<div><label for="lf-format">Output format <span class="hint">(optional)</span></label><input id="lf-format" type="text" placeholder="e.g. Table + checklist"></div></div>' +
      '<div class="form-error" id="lf-err"></div>' +
      '<div class="row"><button class="btn btn-gold" type="submit">Generate prompt</button></div></form>' +
      '<div id="lf-out" class="hidden mt"><label for="lf-prompt">Generated prompt <span class="hint">(editable)</span></label>' +
      '<textarea id="lf-prompt" class="big" style="min-height:260px"></textarea>' +
      '<div class="row mt-sm"><button class="btn btn-sm" data-refine="detailed">Make more detailed</button>' +
      '<button class="btn btn-sm" data-refine="concise">Make concise</button>' +
      '<button class="btn btn-sm" data-refine="steps">Add step-by-step plan</button></div>' +
      '<div class="row mt"><button class="btn btn-gold" id="lf-copy">Copy</button>' +
      '<button class="btn btn-teal" id="lf-open">Open ChatGPT</button>' +
      '<button class="btn" id="lf-save">Save to library</button>' +
      '<button class="btn" id="lf-task">Save as task</button></div></div></div>';
    window.App.launcherPrefill = '';
    var selected = [];
    /* v2: agent chips / Prompt of the Day can preselect a single agent. */
    if (window.App.launcherAgent) {
      selected = [window.App.launcherAgent];
      window.App.launcherAgent = '';
      qs(el, '#lf-mode').value = 'single';
      qs(el, '#lf-agents').classList.remove('hidden');
      qsa(el, '[data-lf-agent]').forEach(function (c) { c.classList.toggle('active', selected.indexOf(c.getAttribute('data-lf-agent')) !== -1); });
    }
    qs(el, '#lf-mode').addEventListener('change', function (e) {
      qs(el, '#lf-agents').classList.toggle('hidden', e.target.value === 'auto');
    });
    on(el, '[data-lf-agent]', 'click', function (e, n) {
      var id = n.getAttribute('data-lf-agent');
      var mode = qs(el, '#lf-mode').value;
      if (mode === 'single') selected = [id];
      else { var i = selected.indexOf(id); if (i === -1) selected.push(id); else selected.splice(i, 1); }
      qsa(el, '[data-lf-agent]').forEach(function (c) { c.classList.toggle('active', selected.indexOf(c.getAttribute('data-lf-agent')) !== -1); });
    });
    qs(el, '#launchForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var request = qs(el, '#lf-request').value.trim();
      if (!request) { qs(el, '#lf-err').textContent = 'Write your request first.'; return; }
      var mode = qs(el, '#lf-mode').value;
      if (mode !== 'auto' && !selected.length) { qs(el, '#lf-err').textContent = 'Choose at least one agent, or let the Brain choose.'; return; }
      qs(el, '#lf-err').textContent = '';
      var lang = qs(el, '#lf-lang').value;
      var assignments = window.Brain.route(request, mode, selected, lang).filter(function (a) { return a.agent.id !== 'brain'; });
      if (!assignments.length) assignments = [{ agent: window.Agents.byId('brain') }];
      var shared = {
        request: request, language: lang,
        objective: qs(el, '#lf-objective').value.trim(),
        context: qs(el, '#lf-context').value.trim(),
        resources: qs(el, '#lf-resources').value.trim(),
        constraints: qs(el, '#lf-constraints').value.trim(),
        deliverable: qs(el, '#lf-deliverable').value.trim(),
        format: qs(el, '#lf-format').value.trim()
      };
      generated = assignments.map(function (a) {
        var opts = Object.assign({}, shared, { agent: a.agent });
        return (assignments.length > 1 ? '===== ' + a.agent.name.toUpperCase() + ' =====\n\n' : '') + window.Brain.buildPrompt(opts);
      }).join('\n\n');
      qs(el, '#lf-prompt').value = generated;
      qs(el, '#lf-out').classList.remove('hidden');
      S.log('prompt', 'Generated a prompt in the Command Launcher (' + assignments.map(function (a) { return a.agent.name; }).join(', ') + ').');
      qs(el, '#lf-out').scrollIntoView({ behavior: 'smooth' });
    });
    on(el, '[data-refine]', 'click', function (e, n) {
      var ta = qs(el, '#lf-prompt');
      ta.value = window.Brain.refine(ta.value, n.getAttribute('data-refine'), qs(el, '#lf-lang').value);
      S.log('prompt', 'Refined a prompt (' + n.getAttribute('data-refine') + ').');
      window.UI.toast('Prompt refined.');
    });
    qs(el, '#lf-copy').addEventListener('click', function () { copyText(qs(el, '#lf-prompt').value, 'Prompt'); });
    qs(el, '#lf-open').addEventListener('click', function () { openChatGPT(qs(el, '#lf-prompt').value); });
    qs(el, '#lf-save').addEventListener('click', function () {
      var request = qs(el, '#lf-request').value.trim();
      st().prompts.unshift({ id: S.uid(), title: (request || 'Launcher prompt').slice(0, 60), category: 'Saved from Launcher', agentId: selected[0] || 'brain', body: qs(el, '#lf-prompt').value, favorite: false, createdAt: S.nowISO() });
      S.save(); S.log('prompt', 'Saved a Launcher prompt to the library.');
      window.UI.toast('Saved to Prompt Library.');
    });
    qs(el, '#lf-task').addEventListener('click', function () {
      taskForm(null, function () { viewLauncher(el); }, { title: qs(el, '#lf-request').value.trim().slice(0, 80), notes: qs(el, '#lf-prompt').value.slice(0, 500), agentId: selected[0] || 'brain' });
    });
  }

  /* ================= AGENTS ================= */
  function viewAgents(el) {
    el.innerHTML = '<h1>AI Agents</h1><p class="muted">Eight specialist workspaces. In this version they are prompt-based assistants: they organize and write expert prompts on-device.</p>' +
      '<div class="grid grid-cards mt">' + window.Agents.list.map(function (a) {
        return '<button class="card agent-card" data-agent-open="' + a.id + '"><span class="agent-icon">' + a.icon + '</span>' +
          '<div class="item-title mt-sm">' + esc(a.name) + '</div><div class="small gold">' + esc(a.tagline) + '</div>' +
          '<p class="small">' + esc(a.mission) + '</p><span class="badge badge-teal">Prompt-based assistant</span></button>';
      }).join('') + '</div>';
    on(el, '[data-agent-open]', 'click', function (e, n) { window.App.go('agent/' + n.getAttribute('data-agent-open')); });
  }

  function viewAgentDetail(el, id) {
    var a = window.Agents.byId(id);
    var s = st();
    var projects = s.projects.filter(function (p) { return p.agentId === a.id; });
    var tasks = s.tasks.filter(function (t) { return t.agentId === a.id; });
    var prompts = s.prompts.filter(function (p) { return p.agentId === a.id; });
    el.innerHTML = '<button class="btn btn-ghost btn-sm" data-nav="agents">← All agents</button>' +
      '<div class="card forest mt"><div class="row"><span class="agent-icon">' + a.icon + '</span><div><h1 style="margin:0">' + esc(a.name) + '</h1><div class="gold">' + esc(a.tagline) + '</div></div></div>' +
      '<p class="mt-sm">' + esc(a.mission) + '</p><span class="badge badge-teal">Prompt-based assistant — execution via ChatGPT handoff</span></div>' +
      '<h2>Capabilities</h2><div class="card"><ul class="tight">' + a.capabilities.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') + '</ul></div>' +
      '<h2>Starter commands</h2><div class="row">' + a.starterCommands.map(function (c, i) {
        return '<button class="btn btn-sm" data-starter="' + i + '">' + esc(c) + '</button>';
      }).join('') + '</div>' +
      '<h2>Related projects</h2>' + (projects.length ? '<div class="list">' + projects.map(function (p) {
        return '<div class="item"><div style="flex:1"><div class="item-title">' + esc(p.title) + '</div><div class="small">Next: ' + esc(p.nextStep || '—') + '</div></div>' + statusBadge(p.status) + '</div>';
      }).join('') + '</div>' : '<div class="empty">No projects led by this agent yet.</div>') +
      '<h2>Related tasks</h2>' + (tasks.length ? '<div class="list">' + tasks.map(taskItemHTML).join('') + '</div>' : '<div class="empty">No tasks assigned to this agent yet.</div>') +
      '<h2>Library prompts</h2>' + (prompts.length ? '<div class="list">' + prompts.map(function (p) {
        return '<div class="item"><div style="flex:1"><div class="item-title">' + esc(p.title) + '</div><div class="small">' + esc(p.body.slice(0, 110)) + '…</div></div>' +
          '<div class="row"><button class="btn btn-ghost btn-sm" data-prompt-use="' + p.id + '">Use</button><button class="btn btn-ghost btn-sm" data-prompt-copy="' + p.id + '">Copy</button></div></div>';
      }).join('') + '</div>' : '<div class="empty">No saved prompts for this agent yet.</div>');
    window.App.wireNav(el);
    on(el, '[data-starter]', 'click', function (e, n) {
      window.App.prefill = a.starterCommands[parseInt(n.getAttribute('data-starter'), 10)];
      brainState.mode = 'single'; brainState.selected = [a.id];
      window.App.go('brain');
    });
    on(el, '[data-prompt-use]', 'click', function (e, n) {
      var p = st().prompts.filter(function (x) { return x.id === n.getAttribute('data-prompt-use'); })[0];
      if (p) { window.App.launcherPrefill = p.body; window.App.go('launcher'); }
    });
    on(el, '[data-prompt-copy]', 'click', function (e, n) {
      var p = st().prompts.filter(function (x) { return x.id === n.getAttribute('data-prompt-copy'); })[0];
      if (p) copyText(p.body, 'Prompt');
    });
    wireTaskItems(el, function () { viewAgentDetail(el, id); });
  }

  /* ================= PROMPT LIBRARY ================= */
  var libState = { q: '', cat: 'All', favOnly: false };
  function promptForm(p, rerender) {
    var v = p || { title: '', category: 'Business', agentId: 'business', body: '', favorite: false };
    var cats = ['Business', 'Research', 'Learning', 'Organization', 'Technology', 'Automation', 'Career', 'Saved from Brain', 'Saved from Launcher'];
    window.UI.openModal(p ? 'Edit prompt' : 'Add prompt',
      '<form id="promptForm"><label for="prf-title">Title</label><input id="prf-title" name="title" type="text" required value="' + esc(v.title) + '">' +
      '<div class="form-grid"><div><label for="prf-cat">Category</label><select id="prf-cat" name="category">' +
      cats.map(function (c) { return '<option' + (c === v.category ? ' selected' : '') + '>' + c + '</option>'; }).join('') + '</select></div>' +
      '<div><label for="prf-agent">Agent</label><select id="prf-agent" name="agentId">' + agentOptions(v.agentId) + '</select></div></div>' +
      '<label for="prf-body">Prompt text</label><textarea id="prf-body" name="body" class="big" required>' + esc(v.body) + '</textarea>' +
      '<label class="checkline"><input type="checkbox" name="favorite"' + (v.favorite ? ' checked' : '') + '> Favorite</label>' +
      '<div class="form-error" id="prf-err"></div><div class="row mt"><button class="btn btn-gold" type="submit">Save prompt</button><button class="btn btn-ghost" type="button" data-close>Cancel</button></div></form>');
    qs(document, '#promptForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var f = new FormData(e.target);
      var title = String(f.get('title') || '').trim(), body = String(f.get('body') || '').trim();
      if (!title || !body) { qs(document, '#prf-err').textContent = 'Title and prompt text are required.'; return; }
      var data = { title: title, category: f.get('category'), agentId: f.get('agentId'), body: body, favorite: !!f.get('favorite') };
      if (p) { Object.assign(p, data); S.log('prompt', 'Updated prompt: ' + title); }
      else { data.id = S.uid(); data.createdAt = S.nowISO(); st().prompts.unshift(data); S.log('prompt', 'Created prompt: ' + title); }
      S.save(); window.UI.closeModal(); window.UI.toast('Prompt saved.'); rerender();
    });
  }
  function viewLibrary(el) {
    var s = st();
    var cats = ['All'].concat(Array.from(new Set(s.prompts.map(function (p) { return p.category; }))));
    var list = s.prompts.filter(function (p) {
      if (libState.cat !== 'All' && p.category !== libState.cat) return false;
      if (libState.favOnly && !p.favorite) return false;
      if (libState.q && (p.title + ' ' + p.body).toLowerCase().indexOf(libState.q.toLowerCase()) === -1) return false;
      return true;
    });
    el.innerHTML = '<h1>Prompt Library</h1><p class="muted">Reusable expert prompts. Tap Use to load one into the Command Launcher.</p>' +
      '<div class="searchbar"><input type="text" id="lib-q" placeholder="Search prompts…" value="' + esc(libState.q) + '" aria-label="Search prompts">' +
      '<button class="btn btn-gold" id="lib-add">Add prompt</button></div>' +
      '<div class="seg">' + cats.map(function (c) { return '<button class="chip' + (libState.cat === c ? ' active' : '') + '" data-cat="' + esc(c) + '">' + esc(c) + '</button>'; }).join('') +
      '<button class="chip' + (libState.favOnly ? ' active' : '') + '" id="lib-fav">★ Favorites</button></div>' +
      '<div class="grid grid-cards mt">' + (list.length ? list.map(function (p) {
        return '<div class="card"><div class="row-between"><div class="item-title">' + esc(p.title) + '</div>' +
          '<button class="fav-btn' + (p.favorite ? ' on' : '') + '" data-fav="' + p.id + '" aria-label="Toggle favorite">★</button></div>' +
          '<div class="row"><span class="badge badge-teal">' + esc(p.category) + '</span><span class="badge">' + esc(agentName(p.agentId)) + '</span></div>' +
          '<p class="small">' + esc(p.body.slice(0, 180)) + (p.body.length > 180 ? '…' : '') + '</p>' +
          '<div class="row"><button class="btn btn-gold btn-sm" data-use="' + p.id + '">Use</button>' +
          '<button class="btn btn-teal btn-sm" data-copy="' + p.id + '">Copy</button>' +
          '<button class="btn btn-ghost btn-sm" data-edit="' + p.id + '">Edit</button>' +
          '<button class="btn btn-danger btn-sm" data-del="' + p.id + '">Delete</button></div></div>';
      }).join('') : '<div class="empty">No prompts match. Clear the search or add a new prompt.</div>') + '</div>';
    qs(el, '#lib-q').addEventListener('input', function (e) { libState.q = e.target.value; viewLibrary(el); var q = qs(el, '#lib-q'); q.focus(); q.setSelectionRange(q.value.length, q.value.length); });
    qs(el, '#lib-add').addEventListener('click', function () { promptForm(null, function () { viewLibrary(el); }); });
    qs(el, '#lib-fav').addEventListener('click', function () { libState.favOnly = !libState.favOnly; viewLibrary(el); });
    on(el, '[data-cat]', 'click', function (e, n) { libState.cat = n.getAttribute('data-cat'); viewLibrary(el); });
    on(el, '[data-fav]', 'click', function (e, n) {
      var p = st().prompts.filter(function (x) { return x.id === n.getAttribute('data-fav'); })[0];
      if (p) { p.favorite = !p.favorite; S.save(); viewLibrary(el); }
    });
    on(el, '[data-use]', 'click', function (e, n) {
      var p = st().prompts.filter(function (x) { return x.id === n.getAttribute('data-use'); })[0];
      if (p) { window.App.launcherPrefill = p.body; window.App.go('launcher'); }
    });
    on(el, '[data-copy]', 'click', function (e, n) {
      var p = st().prompts.filter(function (x) { return x.id === n.getAttribute('data-copy'); })[0];
      if (p) copyText(p.body, 'Prompt');
    });
    on(el, '[data-edit]', 'click', function (e, n) { promptForm(st().prompts.filter(function (x) { return x.id === n.getAttribute('data-edit'); })[0], function () { viewLibrary(el); }); });
    on(el, '[data-del]', 'click', function (e, n) {
      var id = n.getAttribute('data-del');
      window.UI.confirm('Delete this prompt?', '').then(function (ok) {
        if (!ok) return;
        var p = st().prompts.filter(function (x) { return x.id === id; })[0];
        st().prompts = st().prompts.filter(function (x) { return x.id !== id; });
        S.save(); S.log('prompt', 'Deleted prompt: ' + (p ? p.title : id)); viewLibrary(el);
      });
    });
  }

  /* ================= PROJECTS ================= */
  function viewProjects(el) {
    var s = st();
    el.innerHTML = '<h1>Projects</h1><p class="muted">Your ventures and goals, each with a lead agent and a clear next step.</p>' +
      '<div class="row mt"><button class="btn btn-gold" id="proj-add">Add project</button></div>' +
      '<div class="grid grid-cards mt">' + (s.projects.length ? s.projects.map(function (p) {
        var linked = s.tasks.filter(function (t) { return t.projectId === p.id; });
        var open = linked.filter(function (t) { return t.status !== 'Done'; }).length;
        return '<div class="card"><div class="row-between"><div class="item-title">' + esc(p.title) + '</div>' + statusBadge(p.status) + '</div>' +
          '<p class="small">' + esc(p.description) + '</p>' +
          '<div class="progress mt-sm" role="progressbar" aria-valuenow="' + p.progress + '" aria-valuemin="0" aria-valuemax="100"><div style="width:' + p.progress + '%"></div></div>' +
          '<div class="small mt-sm">' + p.progress + '% · Lead: ' + esc(agentName(p.agentId)) + ' · ' + linked.length + ' tasks (' + open + ' open)</div>' +
          (p.nextStep ? '<p class="small"><strong>Next:</strong> ' + esc(p.nextStep) + '</p>' : '') +
          '<div class="row mt-sm"><button class="btn btn-ghost btn-sm" data-proj-edit="' + p.id + '">Edit</button>' +
          '<button class="btn btn-ghost btn-sm" data-proj-tasks="' + p.id + '">Tasks</button>' +
          '<button class="btn btn-danger btn-sm" data-proj-del="' + p.id + '">Delete</button></div></div>';
      }).join('') : '<div class="empty">No projects yet. Add your first project.</div>') + '</div>';
    qs(el, '#proj-add').addEventListener('click', function () { projectForm(null, function () { viewProjects(el); }); });
    on(el, '[data-proj-edit]', 'click', function (e, n) { projectForm(n.getAttribute('data-proj-edit'), function () { viewProjects(el); }); });
    on(el, '[data-proj-tasks]', 'click', function (e, n) { window.App.taskProjectFilter = n.getAttribute('data-proj-tasks'); window.App.go('tasks'); });
    on(el, '[data-proj-del]', 'click', function (e, n) {
      var id = n.getAttribute('data-proj-del');
      var p = st().projects.filter(function (x) { return x.id === id; })[0];
      window.UI.confirm('Delete this project?', 'Its tasks stay, but lose their project link.').then(function (ok) {
        if (!ok) return;
        st().projects = st().projects.filter(function (x) { return x.id !== id; });
        st().tasks.forEach(function (t) { if (t.projectId === id) t.projectId = ''; });
        S.save(); S.log('project', 'Deleted project: ' + (p ? p.title : id)); viewProjects(el);
      });
    });
  }

  /* ================= TASKS ================= */
  var taskState = { filter: 'All' };
  function viewTasks(el) {
    var s = st(), today = S.todayISO();
    var projFilter = window.App.taskProjectFilter || '';
    var list = s.tasks.filter(function (t) {
      if (projFilter && t.projectId !== projFilter) return false;
      if (taskState.filter === 'Today') return t.status !== 'Done' && t.due === today;
      if (taskState.filter === 'Overdue') return t.status !== 'Done' && t.due && t.due < today;
      if (taskState.filter === 'Done') return t.status === 'Done';
      return true;
    }).sort(function (a, b) {
      var rank = { High: 0, Medium: 1, Low: 2 };
      if (a.status === 'Done' && b.status !== 'Done') return 1;
      if (b.status === 'Done' && a.status !== 'Done') return -1;
      return (rank[a.priority] - rank[b.priority]) || String(a.due || '9999').localeCompare(String(b.due || '9999'));
    });
    el.innerHTML = '<h1>Tasks</h1><p class="muted">One tap completes a task. Sorted by priority, then due date.</p>' +
      '<div class="row mt"><button class="btn btn-gold" id="task-add">Add task</button>' +
      '<select id="task-proj" aria-label="Filter by project" style="width:auto">' + projectOptions(projFilter, true).replace('No project', 'All projects') + '</select></div>' +
      '<div class="seg">' + ['All', 'Today', 'Overdue', 'Done'].map(function (f) {
        return '<button class="chip' + (taskState.filter === f ? ' active' : '') + '" data-tfilter="' + f + '">' + f + '</button>';
      }).join('') + '</div>' +
      '<div class="list mt">' + (list.length ? list.map(taskItemHTML).join('') : '<div class="empty">No tasks in this view. Add one above.</div>') + '</div>';
    qs(el, '#task-add').addEventListener('click', function () { taskForm(null, function () { viewTasks(el); }, { projectId: projFilter }); });
    qs(el, '#task-proj').addEventListener('change', function (e) { window.App.taskProjectFilter = e.target.value; viewTasks(el); });
    on(el, '[data-tfilter]', 'click', function (e, n) { taskState.filter = n.getAttribute('data-tfilter'); viewTasks(el); });
    wireTaskItems(el, function () { viewTasks(el); });
  }

  /* ================= MEMORY ================= */
  var MEM_CATS = ['Personal preferences', 'Projects', 'Professional', 'Learning progress', 'Decisions', 'Reusable instructions'];
  function viewMemory(el) {
    var s = st();
    var pending = s.memories.filter(function (m) { return m.status === 'pending'; });
    var approved = s.memories.filter(function (m) { return m.status === 'approved'; });
    function memHTML(m) {
      return '<div class="item"><div style="flex:1"><div>' + esc(m.text) + '</div>' +
        '<div class="row mt-sm"><span class="badge badge-teal">' + esc(m.category) + '</span><span class="badge">' + esc(m.scope) + '</span>' +
        '<span class="badge">' + esc(S.fmtTime(m.createdAt)) + '</span></div></div>' +
        (m.status === 'pending'
          ? '<div class="row"><button class="btn btn-gold btn-sm" data-mem-approve="' + m.id + '">Approve</button><button class="btn btn-danger btn-sm" data-mem-reject="' + m.id + '">Reject</button></div>'
          : '<div class="row"><button class="btn btn-ghost btn-sm" data-mem-edit="' + m.id + '">Edit</button><button class="btn btn-danger btn-sm" data-mem-del="' + m.id + '">Delete</button></div>') +
        '</div>';
    }
    el.innerHTML = '<h1>Knowledge &amp; Memory</h1>' +
      '<div class="notice mt">This memory lives only in this app on this device. It does not sync with ChatGPT Memory. Export a backup in Settings to move it.</div>' +
      '<div class="card mt"><h2 style="margin-top:0">Add memory</h2>' +
      '<p class="small">' + (s.settings.memoryApproval ? 'Approval is ON: new memories wait in the pending queue until you approve them.' : 'Approval is OFF: new memories save immediately. Turn it on in Settings for full control.') + '</p>' +
      '<form id="memForm"><label for="mf-text">Memory</label><textarea id="mf-text" name="text" required placeholder="e.g. I prefer short, direct answers with checklists"></textarea>' +
      '<div class="form-grid"><div><label for="mf-cat">Category</label><select id="mf-cat" name="category">' + MEM_CATS.map(function (c) { return '<option>' + c + '</option>'; }).join('') + '</select></div>' +
      '<div><label for="mf-scope">Scope</label><select id="mf-scope" name="scope"><option>Long-term</option><option>Temporary project context</option></select></div></div>' +
      '<div class="form-error" id="mf-err"></div><div class="row mt"><button class="btn btn-gold" type="submit">' + (s.settings.memoryApproval ? 'Send to approval queue' : 'Save memory') + '</button></div></form></div>' +
      '<h2>Pending approval (' + pending.length + ')</h2><div class="list">' + (pending.length ? pending.map(memHTML).join('') : '<div class="empty">Nothing waiting. New memories will appear here for your approval.</div>') + '</div>' +
      '<h2>Approved memories (' + approved.length + ')</h2><div class="list">' + (approved.length ? approved.map(memHTML).join('') : '<div class="empty">No approved memories yet.</div>') + '</div>';

    qs(el, '#memForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var f = new FormData(e.target);
      var text = String(f.get('text') || '').trim();
      if (!text) { qs(el, '#mf-err').textContent = 'Write the memory first.'; return; }
      var status = st().settings.memoryApproval ? 'pending' : 'approved';
      st().memories.unshift({ id: S.uid(), category: f.get('category'), text: text, scope: f.get('scope'), status: status, createdAt: S.nowISO() });
      S.save(); S.log('memory', 'Memory ' + (status === 'pending' ? 'added to pending queue' : 'saved') + ': ' + text.slice(0, 60));
      window.UI.toast(status === 'pending' ? 'Waiting in your approval queue below.' : 'Memory saved.');
      viewMemory(el);
    });
    on(el, '[data-mem-approve]', 'click', function (e, n) {
      var m = st().memories.filter(function (x) { return x.id === n.getAttribute('data-mem-approve'); })[0];
      if (m) { m.status = 'approved'; S.save(); S.log('memory', 'Approved memory: ' + m.text.slice(0, 60)); window.UI.toast('Memory approved and saved.'); viewMemory(el); }
    });
    on(el, '[data-mem-reject]', 'click', function (e, n) {
      var id = n.getAttribute('data-mem-reject');
      var m = st().memories.filter(function (x) { return x.id === id; })[0];
      st().memories = st().memories.filter(function (x) { return x.id !== id; });
      S.save(); S.log('memory', 'Rejected memory: ' + (m ? m.text.slice(0, 60) : id)); viewMemory(el);
    });
    on(el, '[data-mem-del]', 'click', function (e, n) {
      var id = n.getAttribute('data-mem-del');
      window.UI.confirm('Delete this memory?', '').then(function (ok) {
        if (!ok) return;
        st().memories = st().memories.filter(function (x) { return x.id !== id; });
        S.save(); S.log('memory', 'Deleted a memory.'); viewMemory(el);
      });
    });
    on(el, '[data-mem-edit]', 'click', function (e, n) {
      var m = st().memories.filter(function (x) { return x.id === n.getAttribute('data-mem-edit'); })[0];
      if (!m) return;
      window.UI.openModal('Edit memory',
        '<form id="memEditForm"><label for="me-text">Memory</label><textarea id="me-text" name="text" required>' + esc(m.text) + '</textarea>' +
        '<div class="form-grid"><div><label for="me-cat">Category</label><select id="me-cat" name="category">' + MEM_CATS.map(function (c) { return '<option' + (c === m.category ? ' selected' : '') + '>' + c + '</option>'; }).join('') + '</select></div>' +
        '<div><label for="me-scope">Scope</label><select id="me-scope" name="scope"><option' + (m.scope === 'Long-term' ? ' selected' : '') + '>Long-term</option><option' + (m.scope !== 'Long-term' ? ' selected' : '') + '>Temporary project context</option></select></div></div>' +
        '<div class="row mt"><button class="btn btn-gold" type="submit">Save</button><button class="btn btn-ghost" type="button" data-close>Cancel</button></div></form>');
      qs(document, '#memEditForm').addEventListener('submit', function (ev) {
        ev.preventDefault();
        var f = new FormData(ev.target);
        m.text = String(f.get('text') || '').trim(); m.category = f.get('category'); m.scope = f.get('scope');
        S.save(); S.log('memory', 'Edited memory: ' + m.text.slice(0, 60));
        window.UI.closeModal(); viewMemory(el);
      });
    });
  }

  /* ================= DOCUMENTS ================= */
  var docState = { q: '' };
  function docForm(d, rerender) {
    var v = d || { type: 'Note', title: '', body: '', projectId: '', agentId: 'brain' };
    window.UI.openModal(d ? 'Edit document' : 'New document',
      '<form id="docForm"><label for="df-title">Title</label><input id="df-title" name="title" type="text" required value="' + esc(v.title) + '">' +
      '<div class="form-grid"><div><label for="df-type">Type</label><select id="df-type" name="type">' +
      ['Note', 'Report', 'Research brief', 'Plan'].map(function (t) { return '<option' + (t === v.type ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select></div>' +
      '<div><label for="df-agent">Agent</label><select id="df-agent" name="agentId">' + agentOptions(v.agentId) + '</select></div>' +
      '<div class="full"><label for="df-proj">Project</label><select id="df-proj" name="projectId">' + projectOptions(v.projectId, true) + '</select></div></div>' +
      '<label for="df-body">Content</label><textarea id="df-body" name="body" class="big" style="min-height:200px">' + esc(v.body) + '</textarea>' +
      '<div class="form-error" id="df-err"></div><div class="row mt"><button class="btn btn-gold" type="submit">Save document</button><button class="btn btn-ghost" type="button" data-close>Cancel</button></div></form>');
    qs(document, '#docForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var f = new FormData(e.target);
      var title = String(f.get('title') || '').trim();
      if (!title) { qs(document, '#df-err').textContent = 'A title is required.'; return; }
      var data = { type: f.get('type'), title: title, body: String(f.get('body') || ''), projectId: f.get('projectId') || '', agentId: f.get('agentId'), updatedAt: S.nowISO() };
      if (d) { Object.assign(d, data); S.log('document', 'Updated document: ' + title); }
      else { data.id = S.uid(); data.createdAt = S.nowISO(); st().documents.unshift(data); S.log('document', 'Created document: ' + title); }
      S.save(); window.UI.closeModal(); window.UI.toast('Document saved.'); rerender();
    });
  }
  function viewDocuments(el) {
    var list = st().documents.filter(function (d) {
      return !docState.q || (d.title + ' ' + d.body).toLowerCase().indexOf(docState.q.toLowerCase()) !== -1;
    });
    el.innerHTML = '<h1>Documents &amp; Reports</h1><p class="muted">Notes, reports, briefs and plans. Download any document as a Markdown file.</p>' +
      '<div class="searchbar"><input type="text" id="doc-q" placeholder="Search documents…" value="' + esc(docState.q) + '" aria-label="Search documents"><button class="btn btn-gold" id="doc-add">New document</button></div>' +
      '<div class="grid grid-cards mt">' + (list.length ? list.map(function (d) {
        return '<div class="card"><div class="row-between"><div class="item-title">' + esc(d.title) + '</div><span class="badge badge-teal">' + esc(d.type) + '</span></div>' +
          '<div class="small">' + esc(S.fmtTime(d.updatedAt)) + (d.projectId ? ' · ' + esc(projectTitle(d.projectId)) : '') + ' · ' + esc(agentName(d.agentId)) + '</div>' +
          '<p class="small">' + esc(d.body.slice(0, 160)) + (d.body.length > 160 ? '…' : '') + '</p>' +
          '<div class="row"><button class="btn btn-gold btn-sm" data-doc-open="' + d.id + '">Open</button>' +
          '<button class="btn btn-ghost btn-sm" data-doc-dl="' + d.id + '">Download .md</button>' +
          '<button class="btn btn-ghost btn-sm" data-doc-edit="' + d.id + '">Edit</button>' +
          '<button class="btn btn-danger btn-sm" data-doc-del="' + d.id + '">Delete</button></div></div>';
      }).join('') : '<div class="empty">No documents found.</div>') + '</div>';
    qs(el, '#doc-q').addEventListener('input', function (e) { docState.q = e.target.value; viewDocuments(el); var q = qs(el, '#doc-q'); q.focus(); q.setSelectionRange(q.value.length, q.value.length); });
    qs(el, '#doc-add').addEventListener('click', function () { docForm(null, function () { viewDocuments(el); }); });
    on(el, '[data-doc-open]', 'click', function (e, n) {
      var d = st().documents.filter(function (x) { return x.id === n.getAttribute('data-doc-open'); })[0];
      if (!d) return;
      window.UI.openModal(d.title, '<div class="row"><span class="badge badge-teal">' + esc(d.type) + '</span><span class="badge">' + esc(S.fmtTime(d.updatedAt)) + '</span></div>' +
        '<div class="doc-body mt">' + esc(d.body) + '</div>' +
        '<div class="row mt"><button class="btn btn-gold btn-sm" id="doc-open-dl">Download .md</button><button class="btn btn-ghost btn-sm" data-close>Close</button></div>');
      qs(document, '#doc-open-dl').addEventListener('click', function () { download(d.title.replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-') + '.md', '# ' + d.title + '\n\n' + d.body, 'text/markdown;charset=utf-8'); });
    });
    on(el, '[data-doc-dl]', 'click', function (e, n) {
      var d = st().documents.filter(function (x) { return x.id === n.getAttribute('data-doc-dl'); })[0];
      if (d) { download(d.title.replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-') + '.md', '# ' + d.title + '\n\n' + d.body, 'text/markdown;charset=utf-8'); S.log('document', 'Downloaded document: ' + d.title); }
    });
    on(el, '[data-doc-edit]', 'click', function (e, n) { docForm(st().documents.filter(function (x) { return x.id === n.getAttribute('data-doc-edit'); })[0], function () { viewDocuments(el); }); });
    on(el, '[data-doc-del]', 'click', function (e, n) {
      var id = n.getAttribute('data-doc-del');
      window.UI.confirm('Delete this document?', '').then(function (ok) {
        if (!ok) return;
        st().documents = st().documents.filter(function (x) { return x.id !== id; });
        S.save(); S.log('document', 'Deleted a document.'); viewDocuments(el);
      });
    });
  }

  /* ================= RESEARCH ================= */
  var resState = { q: '' };
  function researchForm(r, rerender) {
    var v = r || { title: '', question: '', findings: '', sources: '', agentId: 'research', date: S.todayISO() };
    window.UI.openModal(r ? 'Edit research entry' : 'Add research entry',
      '<form id="resForm"><label for="rf-title">Title</label><input id="rf-title" name="title" type="text" required value="' + esc(v.title) + '">' +
      '<label for="rf-q">Question</label><textarea id="rf-q" name="question">' + esc(v.question) + '</textarea>' +
      '<label for="rf-f">Findings</label><textarea id="rf-f" name="findings" class="big">' + esc(v.findings) + '</textarea>' +
      '<label for="rf-s">Sources</label><textarea id="rf-s" name="sources" placeholder="Websites, documents, people — one per line">' + esc(v.sources) + '</textarea>' +
      '<div class="form-grid"><div><label for="rf-agent">Agent</label><select id="rf-agent" name="agentId">' + agentOptions(v.agentId) + '</select></div>' +
      '<div><label for="rf-date">Date</label><input id="rf-date" name="date" type="date" value="' + esc(v.date) + '"></div></div>' +
      '<div class="form-error" id="rf-err"></div><div class="row mt"><button class="btn btn-gold" type="submit">Save entry</button><button class="btn btn-ghost" type="button" data-close>Cancel</button></div></form>');
    qs(document, '#resForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var f = new FormData(e.target);
      var title = String(f.get('title') || '').trim();
      if (!title) { qs(document, '#rf-err').textContent = 'A title is required.'; return; }
      var data = { title: title, question: String(f.get('question') || ''), findings: String(f.get('findings') || ''), sources: String(f.get('sources') || ''), agentId: f.get('agentId'), date: f.get('date') || S.todayISO() };
      if (r) { Object.assign(r, data); S.log('research', 'Updated research: ' + title); }
      else { data.id = S.uid(); data.createdAt = S.nowISO(); st().research.unshift(data); S.log('research', 'Added research: ' + title); }
      S.save(); window.UI.closeModal(); window.UI.toast('Research saved.'); rerender();
    });
  }
  function viewResearch(el) {
    var list = st().research.filter(function (r) {
      return !resState.q || (r.title + ' ' + r.question + ' ' + r.findings).toLowerCase().indexOf(resState.q.toLowerCase()) !== -1;
    });
    el.innerHTML = '<h1>Research History</h1><p class="muted">Saved knowledge: question, verified findings and sources kept together. Brain results can be saved here from the chat.</p>' +
      '<div class="searchbar"><input type="text" id="res-q" placeholder="Search research…" value="' + esc(resState.q) + '" aria-label="Search research"><button class="btn btn-gold" id="res-add">Add entry</button></div>' +
      '<div class="list mt">' + (list.length ? list.map(function (r) {
        return '<div class="card"><div class="row-between"><div class="item-title">' + esc(r.title) + '</div><span class="badge">' + esc(S.fmtDate(r.date)) + '</span></div>' +
          (r.question ? '<p class="small"><strong>Question:</strong> ' + esc(r.question) + '</p>' : '') +
          '<p class="small">' + esc(r.findings.slice(0, 320)) + (r.findings.length > 320 ? '…' : '') + '</p>' +
          (r.sources ? '<p class="small"><strong>Sources:</strong> ' + esc(r.sources.slice(0, 200)) + '</p>' : '') +
          '<div class="row"><span class="badge">' + esc(agentName(r.agentId)) + '</span><span class="spacer"></span>' +
          '<button class="btn btn-ghost btn-sm" data-res-edit="' + r.id + '">Edit</button>' +
          '<button class="btn btn-danger btn-sm" data-res-del="' + r.id + '">Delete</button></div></div>';
      }).join('') : '<div class="empty">No research entries found.</div>') + '</div>';
    qs(el, '#res-q').addEventListener('input', function (e) { resState.q = e.target.value; viewResearch(el); var q = qs(el, '#res-q'); q.focus(); q.setSelectionRange(q.value.length, q.value.length); });
    qs(el, '#res-add').addEventListener('click', function () { researchForm(null, function () { viewResearch(el); }); });
    on(el, '[data-res-edit]', 'click', function (e, n) { researchForm(st().research.filter(function (x) { return x.id === n.getAttribute('data-res-edit'); })[0], function () { viewResearch(el); }); });
    on(el, '[data-res-del]', 'click', function (e, n) {
      var id = n.getAttribute('data-res-del');
      window.UI.confirm('Delete this research entry?', '').then(function (ok) {
        if (!ok) return;
        st().research = st().research.filter(function (x) { return x.id !== id; });
        S.save(); S.log('research', 'Deleted a research entry.'); viewResearch(el);
      });
    });
  }

  /* ================= ACTIVITY ================= */
  function viewActivity(el) {
    var s = st();
    el.innerHTML = '<h1>Activity History</h1><p class="muted">Every create, update, generation, approval and export is logged here.</p>' +
      '<div class="row mt"><button class="btn btn-danger" id="act-clear">Clear history</button></div>' +
      '<div class="card mt">' + (s.activity.length ? s.activity.map(function (a) {
        return '<div class="activity-item"><span class="activity-time">' + esc(S.fmtTime(a.ts)) + '</span><span><span class="badge">' + esc(a.type) + '</span> ' + esc(a.message) + '</span></div>';
      }).join('') : '<div class="empty">No activity recorded.</div>') + '</div>';
    qs(el, '#act-clear').addEventListener('click', function () {
      window.UI.confirm('Clear activity history?', 'This removes the log only — your projects, tasks and other data stay.').then(function (ok) {
        if (!ok) return;
        st().activity = []; S.save(); S.log('system', 'Activity history cleared.');
        viewActivity(el);
      });
    });
  }

  /* ================= SETTINGS ================= */
  function viewSettings(el) {
    var s = st(), set = s.settings;
    el.innerHTML = '<h1>Settings</h1><p class="muted">Personalize your Command Center. Everything saves on this device.</p>' +

      '<div class="card mt"><h2 style="margin-top:0">Profile &amp; behavior</h2><form id="setForm">' +
      '<div class="form-grid"><div><label for="sf-name">Your name</label><input id="sf-name" name="name" type="text" value="' + esc(set.name) + '"></div>' +
      '<div><label for="sf-greet">Greeting name <span class="hint">(dashboard)</span></label><input id="sf-greet" name="greetingName" type="text" value="' + esc(set.greetingName) + '"></div>' +
      '<div><label for="sf-autonomy">Autonomy</label><select id="sf-autonomy" name="autonomy">' +
      ['Advanced', 'Balanced', 'Cautious'].map(function (a) { return '<option' + (a === set.autonomy ? ' selected' : '') + '>' + a + '</option>'; }).join('') + '</select></div>' +
      '<div><label for="sf-lang">Default prompt language</label><select id="sf-lang" name="language"><option value="en"' + (set.language === 'en' ? ' selected' : '') + '>English</option><option value="fr"' + (set.language === 'fr' ? ' selected' : '') + '>Français</option></select></div>' +
      '<div><label for="sf-accent">Accent theme</label><select id="sf-accent" name="accent">' + [['teal', 'Teal'], ['gold', 'Gold'], ['violet', 'Violet'], ['rose', 'Rose']].map(function (o) { return '<option value="' + o[0] + '"' + (set.accent === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></div></div>' +
      '<label for="sf-personality">Personality</label><input id="sf-personality" name="personality" type="text" value="' + esc(set.personality) + '">' +
      '<label class="checkline mt-sm"><input type="checkbox" name="memoryApproval"' + (set.memoryApproval ? ' checked' : '') + '> Ask my approval before saving memories (recommended)</label>' +
      '<div class="row mt"><button class="btn btn-gold" type="submit">Save settings</button></div></form></div>' +

      '<div class="card mt"><h2 style="margin-top:0">AI connections</h2>' +
      '<div class="row"><span class="badge badge-ok">Working now (on-device)</span><strong>Central Brain coordinator</strong><span class="small">Routing, subtasks and expert prompts — free, offline.</span></div>' +
      '<div class="row mt-sm"><span class="badge badge-ok">Working — copy/open, free</span><strong>ChatGPT handoff</strong><span class="small">Copy a prompt or open ChatGPT with it pre-filled.</span></div>' +
      '<hr class="divider"><div class="row"><span class="badge badge-gold">Optional — needs your free backend + provider account (may cost money; not required)</span></div>' +
      '<h3>API provider (Phase 2)</h3>' +
      '<p class="small">Status: <strong id="prov-status">' + esc(set.provider.status || 'Not connected') + '</strong>. To connect a model, deploy the included backend stub (<code>api/chat.js</code> in the private import folder) on a free serverless host, put your provider key in its environment variables, then paste the backend URL here. <strong>Never paste API keys into this app</strong> — keys belong only in your backend environment variables.</p>' +
      '<form id="provForm"><div class="form-grid"><div><label for="pv-name">Provider name</label><input id="pv-name" name="name" type="text" placeholder="e.g. OpenAI-compatible" value="' + esc(set.provider.name) + '"></div>' +
      '<div><label for="pv-model">Model</label><input id="pv-model" name="model" type="text" placeholder="e.g. gpt-4o-mini" value="' + esc(set.provider.model) + '"></div>' +
      '<div class="full"><label for="pv-endpoint">Backend endpoint URL</label><input id="pv-endpoint" name="endpoint" type="url" placeholder="https://your-backend.example/api/chat" value="' + esc(set.provider.endpoint) + '"></div></div>' +
      '<div class="row mt"><button class="btn btn-gold" type="submit">Save provider config</button><button class="btn" type="button" id="pv-test">Test connection</button></div>' +
      '<div class="form-error" id="pv-result" role="status"></div></form></div>' +

      '<div class="card mt"><h2 style="margin-top:0">Your data</h2>' +
      '<p class="small">Backups are plain JSON files you control. Export before switching phones or browsers.</p>' +
      '<div class="row"><button class="btn btn-gold" id="data-export">Export backup (JSON)</button>' +
      '<button class="btn" id="data-prompts">Export prompts (.md)</button>' +
      '<label class="btn" for="data-import" style="margin:0">Import backup<input id="data-import" type="file" accept=".json,application/json" class="hidden"></label></div>' +
      '<hr class="divider"><div class="row"><button class="btn" id="data-reset">Reset to starter data</button>' +
      '<button class="btn btn-danger" id="data-erase">Erase all data</button></div></div>' +

      '<div class="card mt"><h2 style="margin-top:0">About this app</h2>' +
      '<p class="small">AI Command Center v2.0 — offline-first personal AI operating system. New in v2: guided tour, plain-language help on every screen, Ctrl/Cmd+K command palette, Quick Capture, Focus Mode, Prompt of the Day, momentum streaks, agent try-chips, and four accent themes. Core features work on-device at zero cost. ChatGPT execution uses the free copy/open handoff. API models are optional and require your own backend; provider usage may cost money and is never required. See README.md in the download package for install and hosting guides.</p></div>';

    qs(el, '#setForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var f = new FormData(e.target);
      set.name = String(f.get('name') || '').trim() || 'Your Name';
      set.greetingName = String(f.get('greetingName') || '').trim();
      set.autonomy = f.get('autonomy'); set.language = f.get('language'); set.accent = f.get('accent');
      set.personality = String(f.get('personality') || '');
      set.memoryApproval = !!f.get('memoryApproval');
      S.save(); S.log('settings', 'Settings updated (language: ' + set.language + ', accent: ' + set.accent + ', memory approval: ' + (set.memoryApproval ? 'on' : 'off') + ').');
      window.App.applyAccent();
      window.UI.toast('Settings saved.');
      viewSettings(el);
    });
    qs(el, '#provForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var f = new FormData(e.target);
      set.provider.name = String(f.get('name') || '').trim();
      set.provider.model = String(f.get('model') || '').trim();
      set.provider.endpoint = String(f.get('endpoint') || '').trim();
      set.provider.status = set.provider.endpoint ? 'Configured — not tested' : 'Not connected';
      S.save(); S.log('settings', 'API provider config saved (status: ' + set.provider.status + ').');
      window.UI.toast('Provider config saved. Use Test connection to verify.');
      viewSettings(el);
    });
    qs(el, '#pv-test').addEventListener('click', function () {
      var out = qs(el, '#pv-result');
      var endpoint = qs(el, '#pv-endpoint').value.trim();
      if (!endpoint) { out.textContent = 'Add your backend endpoint URL first. The app never calls AI providers directly.'; return; }
      out.textContent = 'Testing…';
      var ctrl = ('AbortController' in window) ? new AbortController() : null;
      var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 8000) : null;
      fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ping: true, model: qs(el, '#pv-model').value.trim() }), signal: ctrl ? ctrl.signal : undefined })
        .then(function (res) {
          if (timer) clearTimeout(timer);
          set.provider.status = res.ok ? 'Connected (backend responded ' + res.status + ')' : 'Backend responded ' + res.status + ' — check its configuration';
          S.save(); S.log('settings', 'Provider test: ' + set.provider.status);
          out.textContent = set.provider.status + '. Note: this tests your backend only; model answers still depend on your provider account.';
          qs(el, '#prov-status').textContent = set.provider.status;
        })
        .catch(function () {
          if (timer) clearTimeout(timer);
          set.provider.status = 'Not reachable';
          S.save(); S.log('settings', 'Provider test failed: backend not reachable.');
          out.textContent = 'Not reachable. Check the URL, that the backend is deployed, and that it allows requests from this site (CORS). No key is stored in this app, so nothing sensitive was sent.';
          qs(el, '#prov-status').textContent = set.provider.status;
        });
    });
    qs(el, '#data-export').addEventListener('click', function () {
      download('ai-command-center-backup-' + S.todayISO() + '.json', S.exportJSON(), 'application/json');
      S.log('data', 'Backup exported (JSON).');
      window.UI.toast('Backup downloaded. Keep it somewhere safe.');
    });
    qs(el, '#data-prompts').addEventListener('click', function () {
      var md = '# Prompt Library\n\nExported ' + S.todayISO() + '\n\n' + st().prompts.map(function (p) {
        return '## ' + p.title + '\n\n- Category: ' + p.category + '\n- Agent: ' + agentName(p.agentId) + '\n\n' + p.body + '\n';
      }).join('\n---\n\n');
      download('prompt-library-' + S.todayISO() + '.md', md, 'text/markdown;charset=utf-8');
      S.log('data', 'Prompt library exported (.md).');
    });
    qs(el, '#data-import').addEventListener('change', function (e) {
      var file = e.target.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        window.UI.confirm('Restore this backup?', 'Importing replaces ALL current data in the app with the backup content. Export a fresh backup first if unsure.').then(function (ok) {
          if (!ok) { e.target.value = ''; return; }
          var res = S.importJSON(String(reader.result || ''));
          if (res.ok) { window.App.applyAccent(); window.UI.toast('Backup restored. Welcome back.'); window.App.go('dashboard'); }
          else { window.UI.toast('Import failed: ' + res.error, 'error'); e.target.value = ''; }
        });
      };
      reader.onerror = function () { window.UI.toast('Could not read that file.', 'error'); };
      reader.readAsText(file);
    });
    qs(el, '#data-reset').addEventListener('click', function () {
      window.UI.confirm('Reset to starter data?', 'Your current data will be replaced by the starter examples. Export a backup first if you want to keep it.').then(function (ok) {
        if (!ok) return;
        S.resetToStarter(); window.App.applyAccent(); window.UI.toast('Starter data restored.'); window.App.go('dashboard');
      });
    });
    qs(el, '#data-erase').addEventListener('click', function () {
      window.UI.confirm('Erase ALL data?', 'Projects, tasks, prompts, memories, documents, research, chats — everything in this app will be deleted from this device.').then(function (ok) {
        if (!ok) return;
        window.UI.confirm('Are you absolutely sure?', 'This cannot be undone without a backup file.').then(function (ok2) {
          if (!ok2) return;
          S.eraseAll(); window.App.applyAccent(); window.UI.toast('All data erased. Fresh start.'); window.App.go('dashboard');
        });
      });
    });
  }

  /* ================= MORE ================= */
  function viewMore(el) {
    var items = [
      ['today', 'Today', 'Missions and gates'],
      ['approvals', 'Approvals', 'Decisions waiting for you'],
      ['money', 'Money Pilot', 'Margin checkers'],
      ['tasks', 'Tasks', 'Priorities and deadlines'],
      ['memory', 'Memory', 'Controlled knowledge'],
      ['library', 'Prompt Library', 'Reusable expert prompts'],
      ['documents', 'Documents', 'Notes, reports, plans'],
      ['research', 'Research', 'Saved knowledge'],
      ['activity', 'Activity', 'History of everything'],
      ['settings', 'Settings', 'Profile, data, providers']
    ];
    el.innerHTML = '<h1>More</h1><p class="muted">Every section of your headquarters.</p>' +
      '<div class="more-grid mt">' + items.map(function (it) {
        return '<button class="card more-tile" data-nav="' + it[0] + '"><span class="item-title">' + it[1] + '</span><span class="small">' + it[2] + '</span></button>';
      }).join('') + '</div>';
    window.App.wireNav(el);
  }

  window.Views = {
    dashboard: viewDashboard,
    today: viewToday,
    approvals: viewApprovals,
    money: viewMoney,
    brain: viewBrain,
    launcher: viewLauncher,
    agents: viewAgents,
    agent: viewAgentDetail,
    library: viewLibrary,
    projects: viewProjects,
    tasks: viewTasks,
    memory: viewMemory,
    documents: viewDocuments,
    research: viewResearch,
    activity: viewActivity,
    settings: viewSettings,
    more: viewMore
  };
})();
