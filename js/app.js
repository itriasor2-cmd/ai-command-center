/* AI Command Center — app shell: routing, navigation, modals, toasts, install prompt. */
(function () {
  'use strict';

  function icon(path) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + path + '</svg>';
  }
  var NAV = [
    { id: 'dashboard', label: 'Dashboard', icon: icon('<rect x="3.5" y="3.5" width="7.5" height="7.5" rx="2"/><rect x="13" y="3.5" width="7.5" height="7.5" rx="2"/><rect x="3.5" y="13" width="7.5" height="7.5" rx="2"/><rect x="13" y="13" width="7.5" height="7.5" rx="2"/>') },
    { id: 'today', label: 'Today', icon: icon('<rect x="3.5" y="5" width="17" height="16" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>') },
    { id: 'brain', label: 'Central Brain', icon: icon('<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M18.5 5.5l-2.1 2.1M7.6 16.4l-2.1 2.1"/>') },
    { id: 'agents', label: 'AI Agents', icon: icon('<circle cx="9" cy="8" r="3.2"/><path d="M3.5 20c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5M16 5.4a3.2 3.2 0 0 1 0 5.7M17.8 15.3c1.6.7 2.5 2.2 2.9 4.2"/>') },
    { id: 'launcher', label: 'Command Launcher', icon: icon('<path d="M5 12h14M13 6l6 6-6 6"/>') },
    { id: 'projects', label: 'Projects', icon: icon('<path d="M3.5 7A2.5 2.5 0 0 1 6 4.5h4l2 2.5h6A2.5 2.5 0 0 1 20.5 9.5v7A2.5 2.5 0 0 1 18 19H6a2.5 2.5 0 0 1-2.5-2.5z"/>') },
    { id: 'tasks', label: 'Tasks', icon: icon('<path d="M9 6h11M9 12h11M9 18h11"/><path d="m3.5 6 1.2 1.2L7 5M3.5 12l1.2 1.2L7 11M3.5 18l1.2 1.2L7 17"/>') },
    { id: 'approvals', label: 'Approvals', icon: icon('<path d="M12 3.5 5 6v5.5c0 4.3 3 7.4 7 9 4-1.6 7-4.7 7-9V6z"/><path d="m9 12 2.2 2.2L15.5 10"/>') },
    { id: 'money', label: 'Money Pilot', icon: icon('<circle cx="12" cy="12" r="8.5"/><path d="M12 7v10M15 9.2c-.6-1-1.7-1.5-3-1.5-1.7 0-3 1-3 2.3 0 3 6 1.6 6 4.2 0 1.3-1.3 2.3-3 2.3-1.4 0-2.6-.6-3.2-1.7"/>') },
    { id: 'library', label: 'Prompt Library', icon: icon('<path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.7A1.7 1.7 0 0 0 5 19.7z"/><path d="M5 19.7V4.5M9 7.5h6"/>') },
    { id: 'memory', label: 'Memory', icon: icon('<path d="M12 4a4 4 0 0 1 4 4c1.8.6 3 2.3 3 4.3 0 1.4-.6 2.6-1.6 3.4.3.5.6 1.1.6 1.8 0 1.9-1.6 3.5-3.5 3.5H9.5C7.6 21 6 19.4 6 17.5c0-.7.3-1.3.6-1.8C5.6 14.9 5 13.7 5 12.3 5 10.3 6.2 8.6 8 8a4 4 0 0 1 4-4z"/>') },
    { id: 'documents', label: 'Documents', icon: icon('<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>') },
    { id: 'research', label: 'Research', icon: icon('<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/>') },
    { id: 'activity', label: 'Activity', icon: icon('<path d="M4 12h4l2.5-6 4 12L17 12h3"/>') },
    { id: 'settings', label: 'Settings', icon: icon('<circle cx="12" cy="12" r="3.2"/><path d="M19 12a7 7 0 0 0-.14-1.4l2-1.55-2-3.46-2.36.95A7 7 0 0 0 14.1 5.1L13.72 2.6h-3.44L9.9 5.1a7 7 0 0 0-2.4 1.44l-2.36-.95-2 3.46 2 1.55a7 7 0 0 0 0 2.8l-2 1.55 2 3.46 2.36-.95a7 7 0 0 0 2.4 1.44l.38 2.5h3.44l.38-2.5a7 7 0 0 0 2.4-1.44l2.36.95 2-3.46-2-1.55c.09-.46.14-.93.14-1.4z"/>') }
  ];
  var TABS = ['dashboard', 'brain', 'launcher', 'projects', 'more'];
  var TAB_LABELS = { dashboard: 'Home', brain: 'Brain', launcher: 'Command', projects: 'Projects', more: 'More' };

  var App = {
    prefill: '',
    launcherPrefill: '',
    launcherAgent: '',
    taskProjectFilter: '',
    current: 'dashboard',
    go: function (route) { window.location.hash = '#/' + route; },
    wireNav: function (root) {
      Array.prototype.slice.call(root.querySelectorAll('[data-nav]')).forEach(function (n) {
        n.addEventListener('click', function () { App.go(n.getAttribute('data-nav')); });
      });
    },
    applyAccent: function () {
      var accent = (window.Store.state && window.Store.state.settings.accent) || 'teal';
      if (['teal', 'gold', 'violet', 'rose'].indexOf(accent) === -1) accent = 'teal';
      document.body.setAttribute('data-accent', accent);
      document.body.classList.toggle('accent-teal', accent === 'teal');
      document.body.classList.toggle('accent-gold', accent === 'gold');
      document.body.classList.toggle('accent-violet', accent === 'violet');
      document.body.classList.toggle('accent-rose', accent === 'rose');
    }
  };
  window.App = App;

  /* ---------- UI: toasts, modals, confirms ---------- */
  var UI = {
    toast: function (msg, kind) {
      var root = document.getElementById('toastRoot');
      var t = document.createElement('div');
      t.className = 'toast' + (kind === 'error' ? ' error' : '');
      t.textContent = msg;
      root.appendChild(t);
      setTimeout(function () { t.remove(); }, 4200);
    },
    openModal: function (title, bodyHTML) {
      var root = document.getElementById('modalRoot');
      root.innerHTML = '<div class="modal-backdrop" id="modalBackdrop"><div class="modal" role="dialog" aria-modal="true" aria-label="' +
        title.replace(/"/g, '&quot;') + '"><div class="modal-head"><h2>' + title + '</h2>' +
        '<button class="icon-btn" id="modalClose" aria-label="Close">✕</button></div>' + bodyHTML + '</div></div>';
      document.getElementById('modalClose').addEventListener('click', UI.closeModal);
      document.getElementById('modalBackdrop').addEventListener('click', function (e) {
        if (e.target.id === 'modalBackdrop') UI.closeModal();
      });
      Array.prototype.slice.call(root.querySelectorAll('[data-close]')).forEach(function (n) {
        n.addEventListener('click', UI.closeModal);
      });
      var first = root.querySelector('input, textarea, select, button.btn-gold');
      if (first) setTimeout(function () { first.focus(); }, 60);
    },
    closeModal: function () { document.getElementById('modalRoot').innerHTML = ''; },
    confirm: function (title, body) {
      return new Promise(function (resolve) {
        UI.openModal(title, '<p>' + (body || '') + '</p><div class="row mt">' +
          '<button class="btn btn-gold" id="cf-yes">Yes, continue</button>' +
          '<button class="btn btn-ghost" id="cf-no">Cancel</button></div>');
        document.getElementById('cf-yes').addEventListener('click', function () { UI.closeModal(); resolve(true); });
        document.getElementById('cf-no').addEventListener('click', function () { UI.closeModal(); resolve(false); });
      });
    }
  };
  window.UI = UI;
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') UI.closeModal(); });

  /* ---------- navigation rendering ---------- */
  function renderNav() {
    var side = document.getElementById('sideNav');
    side.innerHTML = NAV.map(function (n) {
      return '<button data-nav="' + n.id + '" class="' + (App.current === n.id || (n.id === 'agents' && App.current === 'agent') ? 'active' : '') + '">' + n.icon + '<span>' + n.label + '</span></button>';
    }).join('');
    App.wireNav(side);
    var tab = document.getElementById('tabBar');
    tab.innerHTML = TABS.map(function (id) {
      var n = NAV.filter(function (x) { return x.id === id; })[0];
      var iconSvg = n ? n.icon : icon('<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>');
      var active = App.current === id || (id === 'more' && TABS.indexOf(App.current) === -1);
      return '<button data-nav="' + id + '" class="' + (active ? 'active' : '') + '">' + iconSvg + '<span>' + TAB_LABELS[id] + '</span></button>';
    }).join('');
    App.wireNav(tab);
  }

  /* ---------- routing ---------- */
  function route() {
    var hash = window.location.hash.replace(/^#\/?/, '') || 'dashboard';
    var parts = hash.split('/');
    var name = parts[0];
    var view = document.getElementById('view');
    App.current = name;
    try {
      if (name === 'agent' && parts[1]) window.Views.agent(view, parts[1]);
      else if (window.Views[name]) window.Views[name](view);
      else { App.current = 'dashboard'; window.Views.dashboard(view); }
    } catch (err) {
      console.error(err);
      view.innerHTML = '<div class="card"><h1>Something went wrong</h1><p class="muted">This view hit an error. Your saved data is untouched — try another section, or reload the app.</p><button class="btn btn-gold" onclick="location.reload()">Reload app</button></div>';
    }
    renderNav();
    if (window.Extras && window.Extras.onRoute) { try { window.Extras.onRoute(App.current); } catch (e) { console.warn('Extras hook failed:', e); } }
    view.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }

  /* ---------- install prompt ---------- */
  var deferredInstall = null;
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredInstall = e;
    var btn = document.getElementById('installBtn');
    if (btn) btn.hidden = false;
  });
  window.addEventListener('appinstalled', function () {
    var btn = document.getElementById('installBtn');
    if (btn) btn.hidden = true;
    UI.toast('AI Command Center installed. Find it on your home screen.');
    window.Store.log('system', 'App installed on this device.');
  });

  /* ---------- init ---------- */
  function init() {
    window.Store.load();
    window.Store.onSaveError(function (msg) { UI.toast(msg, 'error'); });
    App.applyAccent();
    var installBtn = document.getElementById('installBtn');
    if (installBtn) {
      installBtn.addEventListener('click', function () {
        if (!deferredInstall) return;
        deferredInstall.prompt();
        deferredInstall.userChoice.then(function (choice) {
          if (choice.outcome !== 'accepted') UI.toast('Install dismissed — you can install later from the browser menu.');
          deferredInstall = null;
          installBtn.hidden = true;
        });
      });
    }
    App.wireNav(document.querySelector('.topbar'));
    window.addEventListener('hashchange', route);
    route();
    if (window.Extras && window.Extras.init) { try { window.Extras.init(); } catch (e) { console.warn('Extras init failed:', e); } }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
