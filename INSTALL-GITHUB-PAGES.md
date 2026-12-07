# AI Command Center — GitHub Pages Install Steps (Android only)

Route: GitHub Pages (free). Public-clean copy — this guide contains no personal data.
Cost: **$0** on GitHub Free with a **public** repository. No card, no paid plan.
Official references: [GitHub Pages Quickstart](https://docs.github.com/en/pages/quickstart) · [GitHub Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)

## Read this first — privacy, honestly

- GitHub Free publishes Pages only from **public** repositories. Publishing from a private repository needs a paid plan (Pro/Team/Enterprise). The published site itself is public on every normal plan.
- That means: **the app code is visible to anyone. Your data is not.** Everything you type into the installed app (projects, tasks, memories, Money Pilot checks) stays in your phone browser storage on your device. It is never uploaded to GitHub.
- The public PWA therefore ships with **clean, generic starter seeds only** — no prospect phone numbers, no private plans, no personal data in the code. You add your real missions on your phone after installing, or import your private JSON backup on the device.
- Never upload to the repository: passwords, API keys, `.env` files, or a JSON backup containing personal data. The optional `api/` backend stub stays **out** of the Pages upload (Pages is static-only; the stub is for a future server you control).
- GitHub states Pages is not intended as free hosting to run an online business, e-commerce site, or commercial SaaS. Your use is a **personal operating system for yourself**, not a customer-facing shop or a product sold to others. If the app ever becomes a product for customers, we move hosting then — I will flag it before it matters.
- Free limits that apply: published site max 1 GB, soft bandwidth 100 GB/month, soft limit 10 builds/hour, deployments time out after 10 minutes. Your app is a few hundred KB — far inside every limit.

## What you need

- Your Android phone with Chrome.
- The final `ai-command-center-pwa.zip` package.
- About 5 minutes for the GitHub account (can do now, while the build finishes) + about 15 minutes for upload and install.

## Part 1 — Create your free GitHub account (do now, ~5 min)

This part is yours alone: your email code and password never go in chat.

1. In Chrome, open `github.com/signup`.
2. Enter your email, choose a password (type it only on GitHub's page), choose a username. Pick a username you like (for example `yourname` or `yourname-dev`). Signup is the final availability check — if one is taken, try the next.
3. Solve the verification puzzle, tap **Create account**.
4. GitHub emails you a launch code. Enter it on GitHub's page. (Never send the code to me or anyone else.)
5. On the welcome questions, choose **Free** plan if asked. Skip anything asking for payment — the Free plan needs no card.
6. Tell me your username in chat (username only, never the password). Your app address will be `https://YOUR-USERNAME.github.io/ai-command-center/`.

If any screen label differs from these steps, send me a screenshot and I will route you around it immediately.

## Part 2 — Create the repository (~2 min, after the ZIP passes QC)

Paste-ready values:

- Repository name: `ai-command-center`
- Description: `AI Command Center — personal AI operating system (PWA)`
- Visibility: **Public** (required for free Pages)
- Add a README file: **On** (creates the `main` branch we publish from)

Steps:

1. Sign in at `github.com`. Tap **⋮** in Chrome > **Desktop site** (turn it on — GitHub's full buttons appear).
2. Tap **+** (top right) > **New repository**.
3. Type the name and description above. Select **Public**. Turn **Add a README file** on.
4. Tap **Create repository**.

## Part 3 — Upload the app files (~10 min)

GitHub's web upload cannot unzip a ZIP, and Android's file picker handles folders poorly. This folder-by-folder method works reliably on Android.

1. Download the ZIP from Muse, open your **Files** app, tap the ZIP > **Extract**. You now have an `ai-command-center-pwa` folder.
2. In the repository, tap **Code** > **Add file** > **Upload files**. Select these root files from the extracted folder: `index.html`, `manifest.webmanifest`, `sw.js`. Commit message: `Add AI Command Center v1`. Tap **Commit changes**.
3. Create the empty `.nojekyll` file (tells GitHub to serve the app exactly as-is): **Add file** > **Create new file**, name it `.nojekyll`, leave the content empty, tap **Commit changes**.
4. For each folder below: **Add file** > **Create new file**, type the folder path with a placeholder name (example: `css/README.md`), type `css` as content, commit. Then open that folder > **Add file** > **Upload files** > select the real files > commit.
   - `css/` → `styles.css`
   - `js/` → `agents.js`, `store.js`, `brain.js`, `views.js`, `app.js` (plus any extra `.js` files in the final ZIP)
   - `icons/` → `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`
5. Do **not** upload: the `api/` folder, any `.env` file, or any personal JSON backup. Those stay on your phone/computer only.
6. Final check in the repository file list: `index.html` sits at the **root** (not inside a subfolder). This is the #1 cause of a 404.

## Part 4 — Turn on GitHub Pages (~1 min + up to 10 min wait)

1. In the repository, tap **Settings**. If you cannot see Settings, tap the **…** dropdown > **Settings**.
2. In the left sidebar, tap **Pages**.
3. Under **Build and deployment** > **Source**, select **Deploy from a branch**.
4. Under **Branch**, select `main` and `/ (root)`. Tap **Save**.
5. Wait and refresh the Pages settings screen. GitHub shows your live address: `https://YOUR-USERNAME.github.io/ai-command-center/`. Publishing can take up to 10 minutes after a change.

## Part 5 — Install the app on your phone (~2 min)

1. Open your live address in **Chrome** (not inside another app's browser).
2. Let the app load fully once (this caches the offline shell).
3. Tap the app's **Install app** button if it appears — or Chrome **⋮** > **Install app** > **Install**.
4. The Command Center icon appears on your home screen and opens full-screen, like a native app.
5. First-run checks (2 minutes):
   - Create a test task, close the app, reopen — the task is still there.
   - Turn on airplane mode, reopen — the app still loads offline.
   - Open Settings > Backup > Export JSON once, so you know where your safety copy lives.

## Updating the app later

1. Muse gives you the changed files (never a surprise change).
2. In the repository, open the file's folder > **Add file** > **Upload files** > select the new version > commit. Uploading a file with the same name replaces it.
3. Muse bumps the cache version in `sw.js` with each release, so installed copies pick up the update. After publishing, open the app, close it, and open it again to get the new version.

## Troubleshooting

| Problem | Fix |
|---|---|
| 404 at your address | `index.html` must be at repository root; Pages source must be `main` + `/ (root)`; wait up to 10 minutes and refresh |
| No **Install app** option | Use Chrome directly (not an in-app browser); reload once and wait a few seconds; check the three icon files uploaded; the address must start with `https://` |
| Files uploaded flat, folders missing | Upload inside each folder's view (Part 3 step 4), not from the root |
| App shows an old version | Close and reopen twice; if it persists, Chrome ⋮ > Settings > Site settings > your site > Clear & reset, then reinstall (export your JSON backup first) |
| A screen label differs from this guide | Send Muse a screenshot of the exact screen — you get a route-around, not a repeat of the same steps |

## Your gates, unchanged

- Account creation, email codes, and passwords: yours alone, on GitHub's pages.
- Nothing is uploaded or published until you tap it in your account.
- No paid plan, domain, or API is started without Muse explaining the cost first and your explicit approval.
