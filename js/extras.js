/* AI Command Center v2 — extras module.
   Guided tour, plain-language help, command palette, Quick Capture,
   Focus Mode, Prompt of the Day, momentum, agent try-chips,
   accent themes and sharing. Hooks into existing views without
   changing the v1 data model (settings.accent / settings.tourDone /
   focusSessions are additive defaults handled in store.js). */
(function () {
  'use strict';

  var LIVE_URL = 'https://itriasor2-cmd.github.io/ai-command-center/';
  var S = window.Store;

  function st() { return S.state; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function qs(el, sel) { return (el || document).querySelector(sel); }
  function qsa(el, sel) { return Array.prototype.slice.call((el || document).querySelectorAll(sel)); }
  function reducedMotion() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }
  function rerender() {
    try { window.dispatchEvent(new Event('hashchange')); } catch (e) { /* older engines: view refreshes on next navigation */ }
  }
  function copyText(text, label) {
    function done() { window.UI.toast((label || 'Text') + ' copied.'); }
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); done(); } catch (e) { window.UI.toast('Copy failed — select and copy manually.', 'error'); }
      ta.remove();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, fallback);
    } else fallback();
  }

  var AGENT_COLORS = {
    brain: '#e8b64c', business: '#3ec98f', research: '#5ab0ff', learning: '#b79cff',
    organization: '#2bb39a', technology: '#ff9f6e', automation: '#f08bab', career: '#ffd166'
  };
  function agentColor(id) { return AGENT_COLORS[id] || '#e8b64c'; }

  /* ================= HELP ("?" per view) ================= */
  var HELP = {
    dashboard: { title: 'Dashboard — your headquarters', body: 'Your day at a glance: missions, due tasks, decisions waiting, and your eight specialists.', can: ['See what needs you today', 'Start a Focus session on your One Thing', 'Grab the Prompt of the Day', 'Jump anywhere with Search (Ctrl/Cmd+K) or the + button'] },
    today: { title: 'Today — missions & gates', body: 'Your dated missions live here. A gate is a checkpoint that must be true before you act — for example, "exact text approved" before sending anything.', can: ['Add a mission for today or a future date', 'Mark missions Done or Deferred', 'Attach a link (for example a chat or document) to a mission'] },
    agents: { title: 'AI Agents — your eight specialists', body: 'Each specialist is a prompt-based assistant: it organizes work and writes expert prompts on your device. It does not browse, send, or spend by itself — you run the prompt in ChatGPT or with Muse.', can: ['Open a specialist to see its capabilities', 'Tap a "Try:" chip to start a command with that specialist', 'See projects, tasks and prompts linked to each specialist'] },
    brain: { title: 'Central Brain — describe a goal', body: 'Type what you want to achieve in plain language. The Brain picks the right specialists, splits the work into subtasks, and writes an expert prompt for each one.', can: ['Ask for a plan, a week schedule, or a decision', 'Copy a prompt or open it in ChatGPT', 'Turn a plan into a project, tasks, a document, or research'] },
    launcher: { title: 'Command Launcher — expert prompts', body: 'Turn a rough request into a professional, structured prompt you can paste into any AI assistant. Add objective, context and constraints for sharper results.', can: ['Generate a prompt in English or Français', 'Refine it: more detailed, concise, or step-by-step', 'Copy it, open ChatGPT, save it to the Library, or save it as a task'] },
    projects: { title: 'Projects — outcomes with next steps', body: 'A project is an outcome you are moving toward. Every project keeps one clear next step, so you always know the next move.', can: ['Add a project with status and progress', 'Assign a specialist to lead it', 'Update the next step as you make progress'] },
    money: { title: 'Money Pilot — check before you buy', body: 'Two margin checkers that protect your money: product resale (buy under your % of the sell price) and equipment resale (buy at or under your % after a safety reserve).', can: ['Test a buy price and get a BUY / WALK AWAY verdict', 'Save product and equipment cards with your walk-away prices', 'Tune thresholds and reserve to your own rules'] },
    memory: { title: 'Memory — knowledge you approve', body: 'Memories are preferences and instructions the app keeps for you. With approval on, nothing is saved until you say yes. App memory stays on this device and does not sync with ChatGPT Memory.', can: ['Approve or reject proposed memories', 'Add a preference the Brain should respect', 'Delete anything outdated'] },
    settings: { title: 'Settings — make it yours', body: 'Your profile, prompt language, accent theme, data backups, and the optional API connection. Everything saves on this device.', can: ['Pick an accent theme (Teal, Gold, Violet, Rose)', 'Export a JSON backup and import it on another device', 'Replay the guided tour or share the app', 'Optionally connect your own API backend (keys never live in this app)'] },
    approvals: { title: 'Approvals — decisions waiting for you', body: 'A decision inbox. Approving here only records your decision — this app never sends messages, publishes, or spends money by itself.', can: ['Approve, reject, or ask for changes with a note', 'Reopen a decision if plans change'] },
    tasks: { title: 'Tasks — small steps, clear priorities', body: 'Concrete next actions with priority and due dates, linked to projects and specialists.', can: ['Add a task in seconds with the + button', 'Tick tasks done and watch your momentum grow'] },
    library: { title: 'Prompt Library — reusable expert prompts', body: 'Your saved prompts, organized by category and specialist. Star favorites, search, and reuse.', can: ['Use a prompt in the Command Launcher', 'Copy a prompt into any AI assistant', 'Export the whole library as Markdown'] },
    documents: { title: 'Documents — notes & plans', body: 'Plans, reports and notes saved from Brain sessions or written by you.', can: ['Download any document as Markdown', 'Capture a quick note with the + button'] },
    research: { title: 'Research — saved findings', body: 'Questions, verified findings and sources kept together so you can trust and reuse them later.', can: ['Save Brain results as research', 'Add sources after you verify them'] },
    activity: { title: 'Activity — your history', body: 'A private, on-device log of what happened in the app. It also powers your momentum streak.', can: ['Review recent actions', 'Clear the log without touching your data'] },
    more: { title: 'More — every section', body: 'Shortcuts to every part of your headquarters.', can: ['Jump to Today, Approvals, Money Pilot, Memory and more'] }
  };
  function helpFor(route) {
    if (route === 'agent') return HELP.agents;
    return HELP[route] || HELP.dashboard;
  }
  function openHelp(route) {
    var h = helpFor(route);
    window.UI.openModal(h.title,
      '<p>' + esc(h.body) + '</p><h3>What you can do here</h3><ul class="tight">' +
      h.can.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') +
      '</ul><div class="row mt"><button class="btn btn-gold" data-close>Got it</button></div>');
  }
  function injectHelp(view) {
    var h1 = qs(view, 'h1');
    if (!h1 || qs(h1, '.help-btn')) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'help-btn';
    btn.textContent = '?';
    btn.setAttribute('aria-label', 'Help: what is this screen?');
    btn.addEventListener('click', function (e) { e.stopPropagation(); openHelp(window.App.current); });
    h1.appendChild(btn);
  }

  /* ================= GUIDED TOUR ================= */
  var TOUR = [
    { title: 'Welcome to your Command Center', body: '<p>This is your <strong>personal AI operating system</strong> — a headquarters that lives on your phone, works offline, and keeps your data private on your device.</p><p>No account. No cost. No build step. Just open it and run your day.</p>' },
    { title: 'Meet your eight specialists', body: '<p>Business, Research, Learning, Organization, Technology, Automation, Career — coordinated by the <strong>Central Brain</strong>.</p><p>They are honest, prompt-based assistants: they organize your work and write expert prompts here, then you execute them in ChatGPT or with Muse. Tap a <strong>Try:</strong> chip on any agent card to start.</p>' },
    { title: 'Today + Approvals run your day', body: '<p><strong>Today</strong> holds your missions and their gates — checkpoints that must be true before you act.</p><p><strong>Approvals</strong> is your decision inbox. Approving only records your decision; this app never sends, publishes, or spends by itself. You stay in control.</p>' },
    { title: 'Money Pilot protects your margins', body: '<p>Before you buy or price anything, run the numbers: product resale and equipment resale checkers give you a clear <strong>BUY</strong> or <strong>WALK AWAY</strong> verdict against your own thresholds.</p>' },
    { title: 'Private, offline, installable', body: '<p>Everything you enter stays in this browser on your device. Export a JSON backup from Settings any time.</p><p><strong>Tip:</strong> install the app (browser menu → <em>Install app</em>) for a full-screen home-screen icon. Press <strong>Ctrl/Cmd+K</strong> to jump anywhere, and tap <strong>+</strong> to capture a task, note, or prompt in seconds.</p>' }
  ];
  function finishTour(completed) {
    st().settings.tourDone = true;
    S.save();
    S.log('system', completed ? 'Guided tour completed.' : 'Guided tour skipped.');
    window.UI.closeModal();
    if (completed) window.UI.toast('Tour complete. Your headquarters is ready.');
  }
  function openTour(step) {
    step = Math.max(0, Math.min(TOUR.length - 1, step || 0));
    var t = TOUR[step];
    var dots = TOUR.map(function (_, i) { return '<span class="tour-dot' + (i === step ? ' on' : '') + '"></span>'; }).join('');
    window.UI.openModal('Guided tour · ' + (step + 1) + ' of ' + TOUR.length,
      '<h3 class="tour-title">' + esc(t.title) + '</h3>' + t.body +
      '<div class="tour-dots" aria-hidden="true">' + dots + '</div>' +
      '<div class="row mt">' +
      (step > 0 ? '<button class="btn btn-ghost" id="tourBack">Back</button>' : '') +
      (step < TOUR.length - 1 ? '<button class="btn btn-gold" id="tourNext">Next</button>' : '<button class="btn btn-gold" id="tourDone">Start using it</button>') +
      '<button class="btn btn-ghost" id="tourSkip">Skip tour</button></div>');
    var back = qs(document, '#tourBack'); if (back) back.addEventListener('click', function () { openTour(step - 1); });
    var next = qs(document, '#tourNext'); if (next) next.addEventListener('click', function () { openTour(step + 1); });
    var done = qs(document, '#tourDone'); if (done) done.addEventListener('click', function () { finishTour(true); });
    var skip = qs(document, '#tourSkip'); if (skip) skip.addEventListener('click', function () { finishTour(false); });
  }

  /* ================= FOCUS MODE ================= */
  var FOCUS_TOTAL = 25 * 60;
  var focus = { remaining: FOCUS_TOTAL, running: false, timer: null, label: '' };
  function oneThing() {
    var s = st(), today = S.todayISO();
    var pending = s.missions.filter(function (m) { return m.status === 'Pending'; })
      .sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    var todays = pending.filter(function (m) { return m.date === today; });
    if (todays.length) return { kind: 'mission', id: todays[0].id, title: todays[0].title, sub: 'Today\'s mission' };
    if (pending.length) return { kind: 'mission', id: pending[0].id, title: pending[0].title, sub: 'Mission · ' + S.fmtDate(pending[0].date) };
    var rank = { High: 0, Medium: 1, Low: 2 };
    var tasks = s.tasks.filter(function (t) { return t.status !== 'Done'; })
      .sort(function (a, b) {
        var d = (a.due || '9999') < (b.due || '9999') ? -1 : 1;
        return d !== 0 ? d : (rank[a.priority] || 1) - (rank[b.priority] || 1);
      });
    if (tasks.length) return { kind: 'task', id: tasks[0].id, title: tasks[0].title, sub: 'Task · ' + tasks[0].priority + ' priority' };
    return null;
  }
  function fmtClock(sec) {
    var m = Math.floor(sec / 60), s = sec % 60;
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }
  function focusRingOffset() {
    var C = 2 * Math.PI * 34;
    return (C * (1 - focus.remaining / FOCUS_TOTAL)).toFixed(1);
  }
  function focusHTML() {
    var thing = oneThing();
    focus.label = thing ? thing.title : 'Free focus';
    var C = (2 * Math.PI * 34).toFixed(1);
    return '<div class="card focus-card" id="focusCard"><div class="row-between"><h2 style="margin:0">Focus Mode</h2><span class="badge badge-teal">25 minutes</span></div>' +
      '<p class="small">Your One Thing:</p><div class="item-title">' + esc(thing ? thing.title : 'Nothing pending — enjoy a free focus block.') + '</div>' +
      (thing ? '<div class="small">' + esc(thing.sub) + '</div>' : '') +
      '<div class="focus-ring-wrap"><svg class="focus-ring" viewBox="0 0 84 84" role="img" aria-label="Focus timer">' +
      '<circle cx="42" cy="42" r="34" class="ring-track"></circle>' +
      '<circle cx="42" cy="42" r="34" class="ring-prog" id="focusRing" stroke-dasharray="' + C + '" stroke-dashoffset="' + focusRingOffset() + '"></circle></svg>' +
      '<div class="focus-time" id="focusTime" aria-live="off">' + fmtClock(focus.remaining) + '</div></div>' +
      '<div class="row"><button class="btn btn-gold btn-sm" data-focus="start">' + (focus.running ? 'Running…' : 'Start') + '</button>' +
      '<button class="btn btn-sm" data-focus="pause">Pause</button>' +
      '<button class="btn btn-ghost btn-sm" data-focus="reset">Reset</button>' +
      (thing ? '<button class="btn btn-teal btn-sm" data-focus="done">Mark One Thing done</button>' : '') +
      '</div><div class="confetti-zone" id="confettiZone" aria-hidden="true"></div></div>';
  }
  function updateFocusUI() {
    var t = qs(document, '#focusTime'); if (t) t.textContent = fmtClock(focus.remaining);
    var r = qs(document, '#focusRing'); if (r) r.setAttribute('stroke-dashoffset', focusRingOffset());
    var startBtn = qs(document, '[data-focus="start"]'); if (startBtn) startBtn.textContent = focus.running ? 'Running…' : 'Start';
  }
  function confettiBurst() {
    if (reducedMotion()) return;
    var zone = qs(document, '#confettiZone');
    if (!zone) return;
    var colors = ['#2bb39a', '#e8b64c', '#5ab0ff', '#b79cff', '#f08bab', '#3ec98f'];
    var html = '';
    for (var i = 0; i < 24; i++) {
      var left = Math.round(Math.random() * 96);
      var delay = (Math.random() * 0.25).toFixed(2);
      html += '<span class="confetti" style="left:' + left + '%;background:' + colors[i % colors.length] + ';animation-delay:' + delay + 's"></span>';
    }
    zone.innerHTML = html;
    setTimeout(function () { zone.innerHTML = ''; }, 1800);
  }
  function completeFocus() {
    focus.running = false;
    if (focus.timer) { clearInterval(focus.timer); focus.timer = null; }
    focus.remaining = FOCUS_TOTAL;
    st().focusSessions = st().focusSessions || [];
    st().focusSessions.unshift({ id: S.uid(), ts: S.nowISO(), minutes: 25, label: focus.label });
    S.save();
    S.log('focus', 'Completed a 25-minute focus session: ' + focus.label);
    window.UI.toast('Focus session complete. Momentum +1.');
    confettiBurst();
    updateFocusUI();
    setTimeout(rerender, 900);
  }
  function wireFocus(card) {
    qsa(card, '[data-focus]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var act = btn.getAttribute('data-focus');
        if (act === 'start') {
          if (focus.running) return;
          focus.running = true;
          focus.timer = setInterval(function () {
            focus.remaining--;
            if (focus.remaining <= 0) { completeFocus(); return; }
            updateFocusUI();
          }, 1000);
          updateFocusUI();
        } else if (act === 'pause') {
          focus.running = false;
          if (focus.timer) { clearInterval(focus.timer); focus.timer = null; }
          updateFocusUI();
        } else if (act === 'reset') {
          focus.running = false;
          if (focus.timer) { clearInterval(focus.timer); focus.timer = null; }
          focus.remaining = FOCUS_TOTAL;
          updateFocusUI();
        } else if (act === 'done') {
          var thing = oneThing();
          if (!thing) return;
          if (thing.kind === 'mission') {
            var m = st().missions.filter(function (x) { return x.id === thing.id; })[0];
            if (m) { m.status = 'Done'; S.save(); S.log('mission', 'Completed mission: ' + m.title); }
          } else {
            var t = st().tasks.filter(function (x) { return x.id === thing.id; })[0];
            if (t) { t.status = 'Done'; t.updatedAt = S.nowISO(); S.save(); S.log('task', 'Completed task: ' + t.title); }
          }
          window.UI.toast('One Thing done. Nice work.');
          confettiBurst();
          setTimeout(rerender, 500);
        }
      });
    });
  }

  /* ================= PROMPT OF THE DAY ================= */
  var podIndex = null;
  function seededIndex(len) {
    var key = S.todayISO(), h = 0;
    for (var i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
    return len ? h % len : 0;
  }
  function podPrompt() {
    var list = st().prompts;
    if (!list.length) return null;
    if (podIndex === null || podIndex >= list.length) podIndex = seededIndex(list.length);
    return list[podIndex];
  }
  function podHTML() {
    var p = podPrompt();
    if (!p) return '<div class="card"><h2 style="margin-top:0">Prompt of the Day</h2><p class="small">Your library is empty — add a prompt and a daily pick will appear here.</p></div>';
    var agent = window.Agents.byId(p.agentId);
    return '<div class="card pod-card"><div class="row-between"><h2 style="margin:0">Prompt of the Day</h2><span class="badge" style="border-color:' + agentColor(agent.id) + ';color:' + agentColor(agent.id) + '">' + esc(agent.name) + '</span></div>' +
      '<div class="item-title mt-sm">' + esc(p.title) + '</div>' +
      '<p class="small pod-body">' + esc(p.body.slice(0, 220)) + (p.body.length > 220 ? '…' : '') + '</p>' +
      '<div class="row"><button class="btn btn-gold btn-sm" id="podUse">Use in Command</button>' +
      '<button class="btn btn-sm" id="podShuffle">Shuffle</button>' +
      '<button class="btn btn-ghost btn-sm" id="podCopy">Copy</button></div></div>';
  }
  function wirePod(card) {
    var use = qs(card, '#podUse'), sh = qs(card, '#podShuffle'), cp = qs(card, '#podCopy');
    if (use) use.addEventListener('click', function () {
      var p = podPrompt(); if (!p) return;
      window.App.launcherPrefill = p.body;
      window.App.launcherAgent = p.agentId;
      window.App.go('launcher');
    });
    if (sh) sh.addEventListener('click', function () {
      var len = st().prompts.length;
      if (len < 2) return;
      var next = podIndex;
      while (next === podIndex) next = Math.floor(Math.random() * len);
      podIndex = next;
      var wrap = qs(document, '#extrasDash');
      if (wrap) { injectDashboard(qs(document, '#view'), true); }
    });
    if (cp) cp.addEventListener('click', function () { var p = podPrompt(); if (p) copyText(p.body, 'Prompt'); });
  }

  /* ================= MOMENTUM ================= */
  function streakDays() {
    var days = {};
    st().activity.forEach(function (a) { days[S.todayISO(new Date(a.ts))] = true; });
    var cursor = new Date();
    if (!days[S.todayISO(cursor)]) cursor.setDate(cursor.getDate() - 1);
    var n = 0;
    while (days[S.todayISO(cursor)]) { n++; cursor.setDate(cursor.getDate() - 1); }
    return n;
  }
  function momentumHTML() {
    var cutoff = Date.now() - 7 * 24 * 3600 * 1000;
    var s = st();
    var tasksDone = s.tasks.filter(function (t) { return t.status === 'Done' && t.updatedAt && new Date(t.updatedAt).getTime() >= cutoff; }).length;
    var decided = s.approvals.filter(function (a) { return a.decidedAt && new Date(a.decidedAt).getTime() >= cutoff; }).length;
    var focusCount = (s.focusSessions || []).filter(function (f) { return new Date(f.ts).getTime() >= cutoff; }).length;
    var wins = tasksDone + decided + focusCount;
    var streak = streakDays();
    return '<div class="card momentum-card"><div class="row-between"><h2 style="margin:0">Momentum</h2><span class="badge badge-gold">' + streak + '-day streak</span></div>' +
      '<div class="stat-num gold mt-sm">' + wins + '</div><div class="stat-label">wins this week</div>' +
      '<p class="small">' + tasksDone + ' tasks completed · ' + decided + ' decisions made · ' + focusCount + ' focus sessions (last 7 days). ' +
      (streak > 0 ? 'Show up tomorrow to keep the streak alive.' : 'Complete one small thing today to start a streak.') + '</p>' +
      '<button class="btn btn-ghost btn-sm" data-nav="activity">See activity</button></div>';
  }

  /* ================= DASHBOARD INJECTION ================= */
  function injectDashboard(view, force) {
    if (window.App.current !== 'dashboard') return;
    var existing = qs(view, '#extrasDash');
    if (existing && !force) return;
    var html = '<div class="grid grid-cards mt" id="extrasDash">' + focusHTML() + podHTML() + momentumHTML() + '</div>';
    if (existing && force) {
      var tmp = document.createElement('div');
      tmp.innerHTML = html;
      existing.replaceWith(tmp.firstChild);
    } else {
      var anchor = qs(view, '.grid-stats') || qs(view, '.card.forest');
      if (!anchor) return;
      var holder = document.createElement('div');
      holder.innerHTML = html;
      anchor.insertAdjacentElement('afterend', holder.firstChild);
    }
    var wrap = qs(view, '#extrasDash');
    if (!wrap) return;
    wireFocus(qs(wrap, '#focusCard'));
    wirePod(qs(wrap, '.pod-card'));
    window.App.wireNav(wrap);
  }

  /* ================= AGENT SIGNATURE CHIPS ================= */
  function injectAgentChips(view) {
    qsa(view, '.agent-card[data-agent-open]').forEach(function (card) {
      var id = card.getAttribute('data-agent-open');
      var color = agentColor(id);
      card.style.setProperty('--agent-color', color);
      card.classList.add('agent-colored');
      var iconEl = qs(card, '.agent-icon');
      if (iconEl) { iconEl.style.color = color; iconEl.style.borderColor = color; }
      if (qs(card, '.try-chips')) return;
      var agent = window.Agents.byId(id);
      var wrap = document.createElement('div');
      wrap.className = 'try-chips';
      wrap.innerHTML = '<span class="try-label">Try:</span>' + agent.starterCommands.slice(0, 3).map(function (cmd, i) {
        return '<span class="try-chip" role="button" tabindex="0" data-try-agent="' + esc(id) + '" data-try-idx="' + i + '" style="border-color:' + color + '">' + esc(cmd) + '</span>';
      }).join('');
      card.appendChild(wrap);
      qsa(wrap, '.try-chip').forEach(function (chip) {
        function go(e) {
          e.stopPropagation(); e.preventDefault();
          var a = window.Agents.byId(chip.getAttribute('data-try-agent'));
          var cmd = a.starterCommands[parseInt(chip.getAttribute('data-try-idx'), 10)] || '';
          window.App.launcherPrefill = cmd;
          window.App.launcherAgent = a.id;
          window.App.go('launcher');
        }
        chip.addEventListener('click', go);
        chip.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') go(e); });
      });
    });
  }

  /* ================= SETTINGS EXTRAS ================= */
  function setAccent(accent) {
    st().settings.accent = accent;
    S.save();
    S.log('settings', 'Accent theme set to ' + accent + '.');
    window.App.applyAccent();
    var sel = qs(document, '#sf-accent'); if (sel) sel.value = accent;
    qsa(document, '[data-accent-pick]').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-accent-pick') === accent);
      b.setAttribute('aria-pressed', b.getAttribute('data-accent-pick') === accent ? 'true' : 'false');
    });
    window.UI.toast('Accent theme: ' + accent + '.');
  }
  function shareApp() {
    var data = { title: 'AI Command Center', text: 'Your personal AI operating system — offline-first PWA with 8 specialist agents, Focus Mode and a command palette.', url: LIVE_URL };
    if (navigator.share) {
      navigator.share(data).then(function () { S.log('share', 'Shared the app link.'); }, function () { /* user dismissed */ });
    } else {
      copyText(LIVE_URL, 'App link');
      S.log('share', 'Copied the app link for sharing.');
    }
  }
  function injectSettings(view) {
    if (window.App.current !== 'settings' || qs(view, '#extrasSettings')) return;
    var current = st().settings.accent || 'teal';
    var accents = [['teal', 'Teal', '#2bb39a'], ['gold', 'Gold', '#e8b64c'], ['violet', 'Violet', '#b79cff'], ['rose', 'Rose', '#f08bab']];
    var card = document.createElement('div');
    card.className = 'card mt';
    card.id = 'extrasSettings';
    card.innerHTML = '<h2 style="margin-top:0">Look, tour &amp; sharing</h2>' +
      '<p class="small">Accent theme — applies instantly and saves on this device.</p>' +
      '<div class="seg" role="group" aria-label="Accent theme">' + accents.map(function (a) {
        return '<button type="button" class="chip accent-chip' + (a[0] === current ? ' active' : '') + '" data-accent-pick="' + a[0] + '" aria-pressed="' + (a[0] === current ? 'true' : 'false') + '"><span class="accent-dot" style="background:' + a[2] + '"></span>' + a[1] + '</button>';
      }).join('') + '</div>' +
      '<div class="row mt"><button class="btn btn-gold" id="extrasShare">Share app</button>' +
      '<button class="btn" id="extrasTour">Replay tour</button></div>' +
      '<p class="small mt-sm">Sharing sends the live link <strong>' + esc(LIVE_URL) + '</strong> — the public app only. Your private data never leaves this device.</p>';
    view.appendChild(card);
    qsa(card, '[data-accent-pick]').forEach(function (b) {
      b.addEventListener('click', function () { setAccent(b.getAttribute('data-accent-pick')); });
    });
    qs(card, '#extrasShare').addEventListener('click', shareApp);
    qs(card, '#extrasTour').addEventListener('click', function () { openTour(0); });
  }

  /* ================= COMMAND PALETTE ================= */
  var PALETTE_VIEWS = [
    ['dashboard', 'Dashboard'], ['today', 'Today'], ['brain', 'Central Brain'], ['agents', 'AI Agents'],
    ['launcher', 'Command Launcher'], ['projects', 'Projects'], ['tasks', 'Tasks'], ['approvals', 'Approvals'],
    ['money', 'Money Pilot'], ['library', 'Prompt Library'], ['memory', 'Memory'], ['documents', 'Documents'],
    ['research', 'Research'], ['activity', 'Activity'], ['settings', 'Settings']
  ];
  var palette = { items: [], active: 0, open: false };
  function paletteItems(q) {
    q = (q || '').trim().toLowerCase();
    var out = [];
    function match(text) { return !q || String(text || '').toLowerCase().indexOf(q) !== -1; }
    PALETTE_VIEWS.forEach(function (v) { if (match(v[1])) out.push({ kind: 'view', label: v[1], hint: 'Go to view', route: v[0] }); });
    window.Agents.list.forEach(function (a) { if (match(a.name + ' ' + a.tagline)) out.push({ kind: 'agent', label: a.name, hint: a.tagline, route: 'agent/' + a.id }); });
    st().prompts.forEach(function (p) { if (match(p.title + ' ' + p.category)) out.push({ kind: 'prompt', label: p.title, hint: 'Prompt · ' + p.category, id: p.id }); });
    st().projects.forEach(function (p) { if (match(p.title)) out.push({ kind: 'project', label: p.title, hint: 'Project · ' + p.status, route: 'projects' }); });
    st().tasks.forEach(function (t) { if (match(t.title)) out.push({ kind: 'task', label: t.title, hint: 'Task · ' + t.status, route: 'tasks' }); });
    st().missions.forEach(function (m) { if (match(m.title)) out.push({ kind: 'mission', label: m.title, hint: 'Mission · ' + S.fmtDate(m.date), route: 'today' }); });
    return out.slice(0, 30);
  }
  function renderPalette() {
    var list = qs(document, '#paletteList');
    var input = qs(document, '#paletteInput');
    if (!list || !input) return;
    palette.items = paletteItems(input.value);
    if (palette.active >= palette.items.length) palette.active = Math.max(0, palette.items.length - 1);
    list.innerHTML = palette.items.length ? palette.items.map(function (it, i) {
      return '<li role="option" id="pal-' + i + '" aria-selected="' + (i === palette.active ? 'true' : 'false') + '" class="palette-item' + (i === palette.active ? ' active' : '') + '" data-pal="' + i + '"><span class="palette-label">' + esc(it.label) + '</span><span class="palette-hint">' + esc(it.hint) + '</span></li>';
    }).join('') : '<li class="palette-empty">No matches. Try a view, agent, prompt, project, task or mission.</li>';
    input.setAttribute('aria-activedescendant', palette.items.length ? 'pal-' + palette.active : '');
    qsa(list, '[data-pal]').forEach(function (li) {
      li.addEventListener('click', function () { activatePalette(parseInt(li.getAttribute('data-pal'), 10)); });
      li.addEventListener('mousemove', function () {
        var i = parseInt(li.getAttribute('data-pal'), 10);
        if (i !== palette.active) { palette.active = i; renderPalette(); }
      });
    });
    var activeEl = qs(list, '.palette-item.active');
    if (activeEl && activeEl.scrollIntoView) activeEl.scrollIntoView({ block: 'nearest' });
  }
  function activatePalette(i) {
    var it = palette.items[i];
    if (!it) return;
    closePalette();
    if (it.kind === 'prompt') {
      var p = st().prompts.filter(function (x) { return x.id === it.id; })[0];
      if (p) { window.App.launcherPrefill = p.body; window.App.launcherAgent = p.agentId; }
      window.App.go('launcher');
    } else {
      window.App.go(it.route);
    }
  }
  function openPalette() {
    var root = qs(document, '#paletteRoot');
    if (!root) return;
    root.classList.remove('hidden');
    palette.open = true;
    palette.active = 0;
    var input = qs(document, '#paletteInput');
    input.value = '';
    renderPalette();
    setTimeout(function () { input.focus(); }, 30);
  }
  function closePalette() {
    var root = qs(document, '#paletteRoot');
    if (root) root.classList.add('hidden');
    palette.open = false;
    var btn = qs(document, '#paletteBtn');
    if (btn) btn.focus();
  }
  function buildPalette() {
    if (qs(document, '#paletteRoot')) return;
    var root = document.createElement('div');
    root.id = 'paletteRoot';
    root.className = 'palette-backdrop hidden';
    root.innerHTML = '<div class="palette" role="dialog" aria-modal="true" aria-label="Search and jump to anything">' +
      '<input id="paletteInput" type="text" placeholder="Search views, agents, prompts, projects, tasks, missions…" autocomplete="off" role="combobox" aria-expanded="true" aria-controls="paletteList" aria-activedescendant="">' +
      '<ul id="paletteList" role="listbox" aria-label="Results"></ul>' +
      '<div class="palette-foot">↑↓ navigate · Enter open · Esc close</div></div>';
    document.body.appendChild(root);
    root.addEventListener('click', function (e) { if (e.target === root) closePalette(); });
    var input = qs(root, '#paletteInput');
    input.addEventListener('input', function () { palette.active = 0; renderPalette(); });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); palette.active = Math.min(palette.items.length - 1, palette.active + 1); renderPalette(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); palette.active = Math.max(0, palette.active - 1); renderPalette(); }
      else if (e.key === 'Enter') { e.preventDefault(); activatePalette(palette.active); }
      else if (e.key === 'Escape') { e.preventDefault(); closePalette(); }
    });
  }

  /* ================= QUICK CAPTURE ================= */
  function openQuickCapture() {
    window.UI.openModal('Quick Capture',
      '<div class="seg" role="group" aria-label="Capture type">' +
      '<button type="button" class="chip active" data-qc-mode="task">Task</button>' +
      '<button type="button" class="chip" data-qc-mode="note">Note</button>' +
      '<button type="button" class="chip" data-qc-mode="prompt">Prompt</button></div>' +
      '<label for="qc-title">Title</label><input id="qc-title" type="text" placeholder="What needs doing?">' +
      '<label for="qc-body" id="qc-body-label">Notes <span class="hint">(optional)</span></label><textarea id="qc-body" placeholder="Add detail…"></textarea>' +
      '<div id="qc-priority-wrap"><label for="qc-priority">Priority</label><select id="qc-priority"><option>High</option><option selected>Medium</option><option>Low</option></select></div>' +
      '<div class="form-error" id="qc-err"></div>' +
      '<div class="row mt"><button class="btn btn-gold" id="qc-save">Save</button><button class="btn btn-ghost" data-close>Cancel</button></div>');
    var mode = 'task';
    var labels = {
      task: ['What needs doing?', 'Notes <span class="hint">(optional)</span>', 'Add detail…'],
      note: ['Note title', 'Note', 'Write your note…'],
      prompt: ['Prompt title', 'Prompt text', 'Write or paste the prompt…']
    };
    qsa(document, '[data-qc-mode]').forEach(function (b) {
      b.addEventListener('click', function () {
        mode = b.getAttribute('data-qc-mode');
        qsa(document, '[data-qc-mode]').forEach(function (x) { x.classList.toggle('active', x === b); });
        qs(document, '#qc-title').placeholder = labels[mode][0];
        qs(document, '#qc-body-label').innerHTML = labels[mode][1];
        qs(document, '#qc-body').placeholder = labels[mode][2];
        qs(document, '#qc-priority-wrap').classList.toggle('hidden', mode !== 'task');
      });
    });
    qs(document, '#qc-save').addEventListener('click', function () {
      var title = qs(document, '#qc-title').value.trim();
      var body = qs(document, '#qc-body').value.trim();
      var err = qs(document, '#qc-err');
      if (mode === 'task') {
        if (!title) { err.textContent = 'Give the task a title first.'; return; }
        st().tasks.unshift({ id: S.uid(), title: title, notes: body, priority: qs(document, '#qc-priority').value, status: 'To do', due: S.todayISO(), projectId: '', agentId: 'organization', createdAt: S.nowISO(), updatedAt: S.nowISO() });
        S.save(); S.log('task', 'Quick Capture task: ' + title);
        window.UI.toast('Task saved for today.');
      } else if (mode === 'note') {
        if (!title && !body) { err.textContent = 'Write something first.'; return; }
        var noteTitle = title || body.split('\n')[0].slice(0, 60);
        st().documents.unshift({ id: S.uid(), type: 'Note', title: noteTitle, body: body || title, projectId: '', agentId: 'organization', createdAt: S.nowISO(), updatedAt: S.nowISO() });
        S.save(); S.log('document', 'Quick Capture note: ' + noteTitle);
        window.UI.toast('Note saved to Documents.');
      } else {
        if (!body) { err.textContent = 'Write the prompt text first.'; return; }
        var promptTitle = title || body.split('\n')[0].slice(0, 60);
        st().prompts.unshift({ id: S.uid(), title: promptTitle, category: 'Quick capture', agentId: 'brain', body: body, favorite: false, createdAt: S.nowISO() });
        S.save(); S.log('prompt', 'Quick Capture prompt: ' + promptTitle);
        window.UI.toast('Prompt saved to Library.');
      }
      window.UI.closeModal();
      rerender();
    });
  }
  function buildFab() {
    if (qs(document, '#quickFab')) return;
    var fab = document.createElement('button');
    fab.id = 'quickFab';
    fab.className = 'fab';
    fab.type = 'button';
    fab.textContent = '+';
    fab.setAttribute('aria-label', 'Quick capture: add a task, note or prompt');
    fab.addEventListener('click', openQuickCapture);
    document.body.appendChild(fab);
  }

  /* ================= INJECTION ENGINE ================= */
  var injecting = false;
  function injectAll() {
    if (injecting) return;
    var view = qs(document, '#view');
    if (!view || !st()) return;
    injecting = true;
    try {
      injectHelp(view);
      injectDashboard(view, false);
      injectAgentChips(view);
      injectSettings(view);
    } finally {
      injecting = false;
    }
  }
  function onRoute() { injectAll(); }

  function init() {
    if (!st()) return;
    window.App.applyAccent();
    buildPalette();
    buildFab();
    var btn = qs(document, '#paletteBtn');
    if (btn) btn.addEventListener('click', openPalette);
    document.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        if (palette.open) closePalette(); else openPalette();
      }
    });
    var view = qs(document, '#view');
    if (view && window.MutationObserver) {
      var pending = false;
      var observer = new MutationObserver(function () {
        if (injecting || pending) return;
        pending = true;
        setTimeout(function () { pending = false; injectAll(); }, 40);
      });
      observer.observe(view, { childList: true, subtree: true });
    }
    injectAll();
    if (!st().settings.tourDone) {
      setTimeout(function () {
        if (!qs(document, '.modal')) openTour(0);
      }, 650);
    }
  }

  window.Extras = {
    init: init,
    onRoute: onRoute,
    openTour: openTour,
    openPalette: openPalette,
    openQuickCapture: openQuickCapture,
    shareApp: shareApp,
    setAccent: setAccent,
    LIVE_URL: LIVE_URL
  };
})();
