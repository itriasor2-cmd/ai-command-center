# AI Command Center

A personal AI operating system that runs entirely in your browser: eight specialist agent workspaces coordinated by a Central Brain, with projects, tasks, controlled memory, a prompt library, daily missions, an approvals queue, and margin checkers. Installable as a Progressive Web App (PWA) on Android, fully offline after first load, zero cost, no build step, no external dependencies.

## Honest capability labels

- **Working now (on-device)** — Dashboard, Today missions, Approvals, Money Pilot, Central Brain coordination (keyword routing, subtask breakdowns, expert-prompt writing), Command Launcher, all 8 agent workspaces, Prompt Library, Projects, Tasks, Memory with approval queue, Documents, Research History, Activity History, Settings, JSON backup/restore. All of this runs locally and works offline.
- **Works via ChatGPT handoff** — executing the expert prompts the Brain writes. Copy a prompt, or tap "Open ChatGPT" to open ChatGPT with it pre-filled. The agents in this version are *prompt-based assistants*: they organize work and write expert prompts on your device. They are not connected AI models and cannot access your files, messages, or other apps.
- **Optional — needs your free backend + provider account (may cost money; not required)** — direct API model answers inside the app. A server-side stub (`chat.js`) is provided in the download package's `private-import/optional-backend/` folder for you to deploy on a free serverless host. Provider usage may cost money depending on the provider. Nothing in the core app requires this.

## Privacy design (important)

This public app ships with **generic example data only** — no personal names, plans, or numbers in the code. That makes it safe to host on a free public repository (see GitHub Pages below). Everything you enter in the app stays in your browser's local storage **on your device**; the app never uploads it anywhere. Your personal starter data, if you have a private backup file, is imported on-device via Settings → Import backup and never needs to be uploaded anywhere.

## Install on Android

### Option A — GitHub Pages (free, recommended)

Full phone-friendly walkthrough: see **[INSTALL-GITHUB-PAGES.md](INSTALL-GITHUB-PAGES.md)** in this folder.

Summary: create a free GitHub account, create a **public** repository named `ai-command-center`, upload **only the contents of this `ai-command-center/` folder** (so `index.html` sits at the repository root), enable Pages (Settings → Pages → Deploy from branch `main`, root), then open `https://YOUR-USERNAME.github.io/ai-command-center/` in Chrome on Android and choose **Install app** (or ⋮ menu → Add to Home screen). GitHub Free requires a public repository for Pages — safe here because this code contains no personal data. Check GitHub's current free-tier terms before relying on them; free tiers can change.

### Option B — Netlify or Vercel (free tiers)

Create a free account, drag-and-drop this folder (or connect the GitHub repo), deploy, open the HTTPS URL on your phone, and install. Check each platform's current free-tier limits and terms first — they change over time, and this README cannot guarantee they stay free.

### Option C — Local preview

Opening `index.html` directly as a `file://` page lets you preview the interface, but **browsers cannot install a PWA or run its service worker from `file://`**. For a true install you need HTTPS hosting (Options A/B) or `http://localhost` on a computer (for example `python3 -m http.server` in this folder, then open `http://localhost:8000`).

### After installing

1. Open the app → Settings → set your name and preferences.
2. If you have a private backup JSON: Settings → Import backup → choose the file → confirm. Your data then lives only on your device.
3. Export a fresh backup regularly (Settings → Export backup) and keep it somewhere safe.

## Updating the app

Replace the hosted files with the new version, then bump `CACHE_VERSION` in `sw.js` (for example `aicc-v1` → `aicc-v2`) so installed copies refresh their offline cache. Your saved data is not touched by updates; export a backup before updating, as good practice.

## Backup, restore, export

- **Export backup (JSON)** — downloads everything (projects, tasks, prompts, memories, documents, research, missions, approvals, Money Pilot, chats, settings) as one JSON file.
- **Import backup** — restores a backup, replacing current data after a confirmation.
- **Export prompts (.md)** — downloads the Prompt Library as Markdown.
- **Reset to starter data / Erase all data** — in Settings, both behind confirmations.

## Optional API provider (Phase 2)

Settings → AI connections lets you store a provider name, model, and **backend endpoint URL**, and test that your backend responds. The app never calls AI providers directly and never stores API keys. Deploy the provided `chat.js` stub on a serverless host, set `AI_API_KEY` (and optionally `AI_API_ENDPOINT`, `AI_MODEL`) in that host's environment variables, and paste the backend URL into Settings. **Never paste API keys into the app or commit them to a repository.** Provider accounts and usage are your choice and may cost money; the core app is complete without them.

## Architecture

Plain HTML/CSS/JavaScript, no build step, no CDNs, no web fonts (system font stack), relative paths throughout (works under a subpath such as `username.github.io/ai-command-center/`).

```
ai-command-center/
├── index.html              App shell (manifest link, service worker registration)
├── manifest.webmanifest    PWA manifest (standalone, icons 192/512 + maskable)
├── sw.js                   Cache-first offline app shell (versioned cache)
├── .nojekyll               Lets GitHub Pages serve all files as-is
├── css/styles.css          Design system (charcoal / forest-teal / gold, bento, mobile tab bar, desktop sidebar)
├── js/agents.js            The 8 specialist agents (data)
├── js/store.js             localStorage persistence, seeds, activity log, export/import
├── js/brain.js             Local coordinator: routing, subtasks, prompt builder, refiners (EN/FR)
├── js/views.js             All views + event wiring
├── js/app.js               Router, navigation, modals, toasts, install prompt
├── icons/                  App icons (192, 512, maskable 512)
├── README.md               This file
└── INSTALL-GITHUB-PAGES.md Android install walkthrough
```

Data model: one JSON state object in `localStorage` under the key `ai-command-center-v1`, with guarded parsing and storage-error toasts. Export format: `{ "app": "ai-command-center", "exportedAt": "...", "data": { ... } }`.

## Features checklist

- Dashboard with greeting, stats, quick actions, today's missions, agent grid, recent activity
- Today: date-aware missions with status (Pending/Done/Deferred), gate badges, project links, countdown chips
- Approvals: decision inbox (Approve / Reject / Needs changes + note), timestamps, activity logging — approving only records your decision; the app never sends or publishes anything
- Money Pilot: product margin checker (buy-under-threshold rule with return-risk math) and equipment resale checker (buy-at-or-under-threshold rule with reserve), editable thresholds and cards, live verdicts, saved checks
- Central Brain chat: auto/single/multi-agent routing with reasons, subtask breakdowns, consolidated plans, per-agent expert prompts (Copy / Open ChatGPT / Save), save plan as project, add tasks, propose memory, save as research/document; saved sessions
- Command Launcher: structured prompt builder (Role, Objective, Context, Resources, Constraints, Deliverables, Output Format, Quality), refine (detailed / concise / step-by-step), English/Français output
- 8 agent workspaces with missions, capabilities, starter commands, related projects/tasks/prompts
- Prompt Library: search, categories, favorites, full CRUD, 18 starter prompts
- Projects and Tasks: full CRUD, priorities, statuses, due dates, filters, one-tap complete
- Memory: approval queue (default on), categories, long-term vs temporary scope, edit/delete — local only, does not sync with ChatGPT Memory
- Documents & Reports: CRUD, search, Markdown download
- Research History: question/findings/sources entries, search
- Activity History, Settings (profile, language, accent, memory-approval toggle, provider config + honest connection test, data tools)
- Installable PWA: manifest, service worker offline shell, install button when the browser offers it

Not included / requires external services: live AI model answers inside the app (optional Phase 2 backend), sending messages or publishing posts (deliberately never done by this app), cloud sync (use JSON backup files instead).

## License

MIT License — free to use, copy, modify and distribute, with the license notice kept. Provided "as is", without warranty.
