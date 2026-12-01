# SERVE — Deployment on Render (one origin, free tier)

All three apps, the API and realtime are served by the **existing** Render web
service, `serve-final`, from one origin:

| URL | What |
| --- | --- |
| `https://serve-final.onrender.com/` | Student app (Flutter web) |
| `https://serve-final.onrender.com/staff/` | Staff dashboard |
| `https://serve-final.onrender.com/admin/` | Admin portal |
| `https://serve-final.onrender.com/api/…` | REST API (unchanged) |
| `https://serve-final.onrender.com/socket.io/` | Socket.IO realtime (unchanged) |

No domain purchase, no new Render service and no database change. The
database, user accounts, Better Auth, payments (mock / `DEMO_MODE`) and
Socket.IO stay as they are.

## Why one origin

Better Auth's session and OAuth-state cookies are `SameSite=Lax`. When the
apps ran on `*.vercel.app` and the API on `*.onrender.com` (two different
sites), browsers refused those cookies, so no one could stay signed in and
Google sign-in failed. On one origin the cookies are first-party, which works
the same in Chrome, Edge, Safari (macOS and iOS), Firefox and Brave, on
desktop and mobile. Loosening the cookies to `SameSite=None` was rejected:
Safari, every iOS browser, Firefox (for Google sign-in) and Brave block
those, and it would expose Socket.IO to cross-site connections.

## How the build works

`npm run build:render` ([scripts/render-build.sh](../scripts/render-build.sh)):

1. installs Flutter **3.47.9** (pinned) outside the repository checkout;
2. `npm ci --include=dev` (build tools are dev dependencies);
3. builds the backend (`prisma generate` + `tsc`), exactly as before;
4. `npm run build:web`: the staff and admin apps (Vite, base `/staff/` and
   `/admin/`) and the student app (`flutter build web --release`), all calling
   the origin that served them, into `dist/web/{student,staff,admin}`;
5. removes Flutter's intermediate files.

It never runs migrations or seeds and uses no secrets. `npm start` (unchanged)
then serves the API and, because `WEB_ROOT` is set, the three apps. The server
refuses to start if a built app is missing, so a broken build never replaces
the running version.

### Does Render's free tier handle it?

Yes, according to Render's documentation (checked 1 December 2026) and a
from-scratch simulation of the build:

| | Render (Hobby workspace, free service) | Measured in a from-scratch build |
| --- | --- | --- |
| Build machine | Starter pipeline: **2 CPU, 8 GB RAM**, separate from the 512 MB service instance | Largest single process: about 1.4 GB |
| Build disk | 16 GB | about 2.3 GB (Flutter SDK, caches, checkout) |
| Build timeout | 120 minutes | 2 minutes on a 4-CPU machine with nothing cached; estimate 5–10 minutes on Render's 2 CPUs |
| Build OS / tools | Debian 12 with `git`, `curl`, `unzip`, Node, npm | Uses only `git`, `curl`/`unzip` (via Flutter), Node, npm |
| Included build minutes | **500 per month** | estimate up to 10 minutes per deploy |

Render does not document which directories it caches between native builds,
so plan for every deploy to download Flutter again (the script reuses it when
it is still there). At up to 10 minutes per deploy, 500 minutes allow about
50 deploys a month. Turn **Auto-Deploy**
off, or deploy only from merged pull requests, to stay well inside the limit.
If the minutes run out and no payment method is on the workspace, Render
pauses new builds until the next month; the running service keeps working.

GitHub Actions was evaluated as a fallback (build the apps in a workflow and
deploy the result). It is not needed, because Render's 8 GB build machine is
comfortably larger than the build requires.

### Free-tier behaviour to expect

- The service sleeps after 15 minutes without traffic, and the first request
  wakes it in about a minute (Render shows a loading page). This already
  applies to the API today. A free uptime check on `/api/health` every 10–14
  minutes keeps it awake; one service running all month fits inside the 750
  free instance hours.
- Render compresses responses (Brotli/gzip) automatically. The student app's
  first load is several MB of Flutter code; later loads use the browser cache
  (hashed staff/admin assets are cached for a year).
- One origin means one session per browser: signing in as staff in the same
  browser replaces a student session. Use separate browser profiles (or a
  private window) to be signed in as several roles at once, e.g. for demos.

## Deployment steps (owners only)

Nothing below has been done. Each step needs the owner's account. Do them in
this order, after this pull request is merged into the branch Render deploys.

### 1. Google Cloud Console

APIs & Services → Credentials → the Web OAuth client used by the backend:

- **Authorised redirect URIs:** add
  `https://serve-final.onrender.com/api/auth/callback/google`
- **Authorised JavaScript origins:** add `https://serve-final.onrender.com`

Save. Google can take a few minutes to apply the change. (The Vercel entries
can stay until the Vercel deployments are retired.)

### 2. Render: build and start commands

Dashboard → `serve-final` → **Settings → Build & Deploy**:

| Setting | Value |
| --- | --- |
| Build Command | `npm run build:render` |
| Start Command | `npm start` (unchanged) |
| Health Check Path (recommended) | `/api/health` |
| Auto-Deploy | your choice; see the build-minutes note above |

Node.js 22 comes from the repository's `.nvmrc`; do not change it.

Write down the current Build Command first, so it can be restored (step 6).

### 3. Render: environment variables

Dashboard → `serve-final` → **Environment**. Change or add only these; leave
every other variable (database, Better Auth secret, Google client, payment
settings, `TRUST_PROXY`) exactly as it is. Use **Save only** if Render offers
it, so it does not deploy before step 4.

| Variable | Value |
| --- | --- |
| `WEB_ROOT` | `/opt/render/project/src/dist/web` (new) |
| `CORS_ORIGINS` | `https://serve-final.onrender.com` |
| `STUDENT_APP_URL` | `https://serve-final.onrender.com` |
| `STAFF_DASHBOARD_URL` | `https://serve-final.onrender.com/staff/` |
| `ADMIN_PORTAL_URL` | `https://serve-final.onrender.com/admin/` |
| `BETTER_AUTH_URL` | `https://serve-final.onrender.com` (unchanged; check it has no trailing slash) |

Do not set `API_URL`, `VITE_API_URL`, `VITE_BASE` or `VITE_BASE_PATH` on
Render (the build ignores them anyway). Never set `AUTH_TEST_SIGN_IN`.

### 4. Deploy

**Manual Deploy → Clear build cache & deploy.** In the deploy log, look for:

- `==> Installing Flutter 3.47.9`, then `Build complete`;
- at start-up, `SERVE backend listening` with `webApps: true`.

If the build or start fails, Render keeps the previous version running.

### 5. Verify

From any computer with the repository (read-only; never signs in or writes):

```bash
npm run smoke:deploy -- https://serve-final.onrender.com
```

Then by hand, in **Chrome, Safari on an iPhone and Firefox**:

- [ ] `/`, `/staff/` and `/admin/` load; refreshing `/staff/orders` and
      `/admin/canteens` stays in the app.
- [ ] Student: Google sign-in with an `@srmap.edu.in` account works and
      survives a reload; a personal Gmail account is refused.
- [ ] Staff: request access at `/staff/create-account`, then the admin
      approves; staff sign-in shows the dashboard and survives a reload.
- [ ] Admin: sign-in with the provisioned account works and survives a reload.
- [ ] Realtime: a DEMO payment confirmed by the cashier appears on the kitchen
      board, and the student's order screen updates without a refresh.
- [ ] A student cannot open staff or admin pages; staff cannot use admin pages.

Before the first sign-in test, Kruthika can confirm with read-only checks
that the migrations are applied and the admin account exists
(`npx prisma migrate status` with the production `DATABASE_URL`, run from
`backend/`; see the production debug report for the SQL).

### 6. Roll back (if needed)

1. Render → **Events** → the last working deploy → **Rollback**, or
2. restore the old Build Command, remove `WEB_ROOT`, restore the previous
   `CORS_ORIGINS` and app URLs, and deploy. The service is then API-only
   again, as before this change.

No data is touched by deploying or rolling back.

### 7. Afterwards

The Vercel projects are left untouched by this change. Once the Render URLs
work, they can be deleted, or set to redirect to
`https://serve-final.onrender.com`, so nobody uses the old addresses.

## Local check

The same layout runs locally (needs PostgreSQL; see the README):

```bash
npm run test:e2e:single-domain   # builds the apps, serves them on one origin, runs the browser suite
```
