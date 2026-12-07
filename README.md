# AI Command Center

![License: MIT](docs/badges/license-mit.svg)
![PWA](docs/badges/pwa.svg)
![Offline-first](docs/badges/offline.svg)
![No build step](docs/badges/build.svg)
![Dependencies](docs/badges/deps.svg)

**Your personal AI operating system in the browser — eight specialist agents, one Central Brain, zero cost, fully offline after first load.**

**▶ Live demo:** https://itriasor2-cmd.github.io/ai-command-center/

![AI Command Center social preview](docs/social-preview.png)

AI Command Center turns a phone browser into a personal headquarters: plan your day with missions and approval gates, coordinate eight specialist agent workspaces through a Central Brain, generate expert prompts for ChatGPT (or any AI assistant), check business margins before you spend, and keep everything private on your own device. Install it as a PWA and it works like a native app — offline.

## What's new in v2.0

| Feature | What it does |
|---|---|
| 🧭 **Guided tour** | A friendly 5-step first-run tour explains the whole system in plain language. Replay it any time from Settings. |
| ❓ **Help on every screen** | A `?` button on each view opens a short "what you can do here" explainer — no manual needed. |
| ⌕ **Command palette** | Press **Ctrl/Cmd+K** (or tap Search) to jump to any view, agent, prompt, project, task or mission with arrow keys + Enter. |
| ➕ **Quick Capture** | A floating `+` button saves a task, note or prompt in seconds, from anywhere. |
| 🎯 **Focus Mode** | Your "One Thing" (first pending mission or task) with a 25-minute timer ring, completion logging and a small celebration. |
| ✨ **Prompt of the Day** | A date-seeded daily pick from your prompt library, with Shuffle and one-tap "Use in Command". |
| 🔥 **Momentum** | Activity streaks and "wins this week" (tasks done, decisions made, focus sessions) on the Dashboard. |
| 🎨 **Agent try-chips + accents** | Every agent has a signature color and "Try:" example chips that open the Command Launcher prefilled. Four accent themes: Teal, Gold, Violet, Rose. |
| 🔗 **Share + app shortcuts** | Share the live link from Settings; long-press the installed icon for Today / Command / Money / Projects shortcuts. |

## Core features (v1, still here)

- **Central Brain** — describe a goal in plain language; it routes to the right specialists (auto / single / multi), breaks work into subtasks, and writes a consolidated plan with per-agent expert prompts. Save plans as projects, tasks, documents or research.
- **8 specialist agents** — Business & Income, Research & Intelligence, Learning & Education, Personal Organization, Technology & Development, Automation & Workflow, Career & Opportunities, plus the Central Brain. Each has a workspace with capabilities, starter commands, and related projects/tasks/prompts.
- **Command Launcher** — structured prompt builder (Role, Objective, Context, Resources, Constraints, Deliverables, Output Format, Quality), English/Français output, one-tap refinements, copy / open ChatGPT / save to library / save as task.
- **Today missions + Approvals** — dated missions with gates and countdowns; a decision inbox where approving only records your decision (the app never sends, publishes or spends by itself).
- **Money Pilot** — product-resale and equipment-resale margin checkers with BUY / WALK AWAY verdicts against your own thresholds, walk-away cards, reserve math and saved checks.
- **Projects & Tasks** — priorities, due dates, filters, progress, next steps, one-tap completion.
- **Prompt Library** — 18 starter prompts, categories, favorites, search, full CRUD, Markdown export.
- **Controlled Memory** — preferences and instructions saved only after your approval (approval queue on by default).
- **Documents & Research** — plans, notes and verified findings with Markdown download.
- **Backup / restore** — full JSON export/import; your data moves with you between devices.

## Honest capability labels

- **Working now (on-device)** — everything above. Dashboard, tour, palette, Focus Mode, Brain coordination (keyword routing, subtask breakdowns, expert-prompt writing), Launcher, agents, prompts, projects, tasks, memory, documents, research, Today, Approvals, Money Pilot, settings, backup/restore. All local, all offline.
- **Works via ChatGPT handoff** — executing the expert prompts. Copy a prompt, or tap "Open ChatGPT" to open ChatGPT with it pre-filled. The agents are *prompt-based assistants*: they organize work and write expert prompts on your device. They are not connected AI models and cannot access your files, messages or other apps.
- **Optional — needs your free backend + provider account (may cost money; not required)** — direct API model answers inside the app. A server-side stub (`chat.js`) is provided in the download package's `private-import/optional-backend/` folder for a free serverless host. Provider usage may cost money depending on the provider. Nothing in the core app requires this.

## Privacy by design

- This public app ships with **generic example data only** — no personal names, plans or numbers in the code — so it is safe to host on a free public repository.
- Everything you enter stays in your browser's local storage **on your device**. The app never uploads it anywhere; there is no analytics, no tracking, no external requests in the core.
- Your personal starter data, if you have a private backup file, is imported on-device via Settings → Import backup and never needs to be uploaded anywhere.
- **Never paste API keys into the app.** Keys belong only in your optional backend's environment variables.

## Quick start

### Use the live demo (fastest)

Open https://itriasor2-cmd.github.io/ai-command-center/ in Chrome, let it load once, then choose **Install app** (or ⋮ menu → Add to Home screen). After installing: Settings → set your name, replay the tour, and export a backup regularly.

### Host your own copy on GitHub Pages (free)

Full phone-friendly walkthrough: **[INSTALL-GITHUB-PAGES.md](INSTALL-GITHUB-PAGES.md)**.

Summary: create a free GitHub account → create a **public** repository named `ai-command-center` → upload **only the contents of this folder** (so `index.html` sits at the repository root) → enable Pages (Settings → Pages → Deploy from branch `main`, folder `/ (root)`) → open `https://YOUR-USERNAME.github.io/ai-command-center/` in Chrome and install. GitHub Free requires a public repository for Pages — safe here because this code contains no personal data. Check GitHub's current free-tier terms before relying on them; free tiers can change.

### Run locally

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

Opening `index.html` directly as a `file://` page previews the interface, but browsers cannot install a PWA or run its service worker from `file://` — use HTTPS hosting or `http://localhost` for a true install.

## Architecture

Plain HTML/CSS/JavaScript. No build step, no CDNs, no web fonts (system font stack), relative paths throughout (works under a subpath such as `username.github.io/ai-command-center/`).

```mermaid
flowchart TD
    UI[index.html<br/>app shell + topbar] --> APP[js/app.js<br/>hash router, nav, modals, toasts, install]
    APP --> VIEWS[js/views.js<br/>all views + forms]
    APP --> EXTRAS[js/extras.js<br/>tour, help, palette, capture,<br/>focus, momentum, chips, share]
    VIEWS --> BRAIN[js/brain.js<br/>routing, subtasks, prompt builder]
    VIEWS --> STORE[js/store.js<br/>localStorage state, seeds,<br/>export / import, activity log]
    EXTRAS --> STORE
    BRAIN --> AGENTS[js/agents.js<br/>8 specialists, data only]
    STORE --> LS[(localStorage<br/>ai-command-center-v1)]
    SW[sw.js<br/>cache-first shell, aicc-v2] -.->|offline after first load| UI
    BRAIN -->|copy / open handoff| AI[ChatGPT or any AI assistant]
    STORE -.->|optional, your backend only| API[Your API backend<br/>keys in env vars, never in app]
```

```
ai-command-center/
├── index.html               App shell (manifest link, service worker registration)
├── manifest.webmanifest     PWA manifest (standalone, icons, app shortcuts)
├── sw.js                    Cache-first offline app shell (CACHE_VERSION aicc-v2)
├── .nojekyll                Lets GitHub Pages serve all files as-is
├── css/styles.css           Design system (charcoal / forest-teal / accents, mobile tab bar, desktop sidebar)
├── js/agents.js             The 8 specialist agents (data)
├── js/store.js              localStorage persistence, seeds, migration, export/import
├── js/brain.js              Local coordinator: routing, subtasks, prompt builder, refiners (EN/FR)
├── js/views.js              All views + event wiring
├── js/extras.js             v2: tour, help, palette, Quick Capture, Focus, momentum, chips, share
├── js/app.js                Router, navigation, modals, toasts, install prompt
├── icons/                   App icons (192, 512, maskable 512)
├── docs/social-preview.png  Repository social preview (1280×640)
├── README.md                This file
└── INSTALL-GITHUB-PAGES.md  Android install walkthrough
```

Data model: one JSON state object in `localStorage` under the key `ai-command-center-v1`, with guarded parsing, storage-error toasts, and safe additive migrations (v2 adds `settings.accent`, `settings.tourDone` and `focusSessions` defaults without touching existing data). Export format: `{ "app": "ai-command-center", "exportedAt": "...", "data": { ... } }`.

## Updating

Replace the hosted files with the new version, then bump `CACHE_VERSION` in `sw.js` (for example `aicc-v2` → `aicc-v3`) so installed copies refresh their offline cache. Your saved data is not touched by updates; export a backup before updating, as good practice. Installed copies pick up the new shell on next launch (the service worker refreshes in the background).

## Backup, restore, export

- **Export backup (JSON)** — downloads everything (projects, tasks, prompts, memories, documents, research, missions, approvals, Money Pilot, chats, focus sessions, settings) as one JSON file.
- **Import backup** — restores a backup, replacing current data after a confirmation. v1 backups import cleanly into v2 (new fields get safe defaults).
- **Export prompts (.md)** — downloads the Prompt Library as Markdown.
- **Reset to starter data / Erase all data** — in Settings, both behind confirmations.

## Roadmap (honest)

- **Now (v2.0):** everything listed above — fully offline, zero cost, no accounts.
- **Optional Phase 2:** direct model answers through *your own* free backend + provider account (stub included in the download package). The app will never store API keys or call providers directly.
- **Deliberately never:** sending messages, publishing posts, spending money, cloud sync of your data, or tracking. Approvals record decisions; you execute them.
- Ideas under consideration: more accent themes, weekly review view, prompt packs per agent. Suggestions welcome via Issues.

## Contributing

Issues and pull requests are welcome. Ground rules that keep this project trustworthy:

1. Keep the core dependency-free and offline-first (no CDNs, no trackers, no external fonts).
2. Keep capability labels honest — prompt-based assistance is never marketed as a connected model.
3. Never commit personal data, API keys, or private backup files. Public seeds stay generic.
4. Respect `prefers-reduced-motion`, 44px tap targets, and keyboard navigation.
5. Bump `CACHE_VERSION` in `sw.js` with any shell change, and keep `APP_SHELL` in sync with files on disk.

## License

MIT License — free to use, copy, modify and distribute, with the license notice kept. Provided "as is", without warranty. See [LICENSE](LICENSE).

---

*If this headquarters helps you run your day, a ⭐ helps other builders find it.*
