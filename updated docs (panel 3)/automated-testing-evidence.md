# SERVE – Automated Testing Evidence Report

> **Scope.** This report documents the automated test execution referred to in the capstone report (Table 6.2: *"The suites were run by us on 29 November 2026 in a clean copy of the main branch"*). Every count, command and date below is taken from the saved terminal logs of that run. Nothing in this report comes from a new or later execution.

## 1. Testing Overview

On **29 November 2026**, every automated test suite in the SERVE repository was executed against a clean checkout of the `main` branch at commit `e38de63`. The run was performed in a Claude Code cloud session at the team's request.

| Item | Value |
|---|---|
| Execution date | 29 November 2026 (log times 07:22–07:31 UTC, i.e. 12:52–13:01 IST) |
| Code under test | `main` at commit `e38de63744e1dc3c75e5e885f6329897d3a93998` |
| Suites executed | 6 (backend, staff dashboard, admin portal, shared web package, Flutter student app, end-to-end) |
| Tests executed | 1,039 (1,038 passed, 0 failed, 1 skipped) |
| Overall result | All suites passed on their final run |

Two earlier attempts to start the end-to-end suite failed because of test-environment set-up problems, before any test ran. These attempts are described in Section 7.

## 2. Repository and Branch Information

| Item | Value |
|---|---|
| Repository | https://github.com/krutthiikaaa/Serve-final |
| Branch tested | `main` |
| Commit tested | `e38de63744e1dc3c75e5e885f6329897d3a93998` ("Update cto - pranathi.md", 28 Nov 2026 14:52 +0530) |
| How the code was checked out | A separate clean checkout (a `git worktree` detached at `origin/main`) with dependencies installed by `npm ci`. No uncommitted changes were present in application or test code before the run. |
| Commits on `main` after the tested commit (as of this report) | `eb0437b` and `b29cb46` (29 Nov 2026): they add `docs/interviewnotes.md` only. They change no application or test code, so the results apply to the code on `main` today. |
| CI / GitHub Actions | None. The repository has no `.github/workflows` or other CI configuration, so no CI test results exist. |

## 3. Testing Environment

| Component | Version / detail |
|---|---|
| Host | Claude Code cloud container, Linux 6.18 (x86_64), 4 vCPU, about 15 GB RAM |
| Node.js / npm | v22.23.4 / 10.9.9 |
| Flutter | 3.47.4 (stable channel) |
| PostgreSQL | 16.15, local; isolated test database (`serve_test`) |
| Browser for E2E | Chromium pre-installed in the container (`/opt/pw-browsers/chromium`) |
| Backend test configuration | `backend/.env.test` (test-only values; never committed) |

## 4. Testing Frameworks and Tools

| Suite | Location | Framework / tool | Kind of tests |
|---|---|---|---|
| Backend | `backend/tests` | Vitest 5.0.3 with a real PostgreSQL test database | Unit and integration tests of the API modules, database constraints, background jobs and authentication |
| Staff dashboard | `apps/staff` | Vitest 5.0.3 + Testing Library (jsdom) | Component and flow tests |
| Admin portal | `apps/admin` | Vitest 5.0.3 + Testing Library (jsdom) | Component and flow tests |
| Shared web package | `packages/web-shared` | Vitest 5.0.3 (jsdom) | Authentication, API client and realtime helpers |
| Student app | `apps/student/test` | `flutter_test` | Unit, widget and (opt-in) integration tests |
| End-to-end | `e2e/tests` | Playwright 1.56.1 | Real backend + PostgreSQL + staff and admin apps + Flutter web build |

Load testing with k6 is described in the capstone report but is **not** part of this evidence. The k6 scripts are not in the repository, and no k6 run was performed in this session.

## 5. Individual Test Suite Results

All commands were run from the repository root of the clean checkout unless stated otherwise. Dependencies were installed first with `npm ci --no-audit --no-fund` (log: "added 580 packages in 15s").

| # | Suite | Command | Executed | Passed | Failed | Skipped | Status | Started (UTC) | Duration |
|---|---|---|---:|---:|---:|---:|---|---|---|
| 1 | Backend | `npm test --workspace backend` | 613 (37 files) | 613 | 0 | 0 | Passed | 07:22:56 | 107.19 s |
| 2 | Staff dashboard | `npm test --workspace @serve/staff` | 57 (6 files) | 57 | 0 | 0 | Passed | 07:24:44 | 4.12 s |
| 3 | Admin portal | `npm test --workspace @serve/admin` | 63 (13 files) | 63 | 0 | 0 | Passed | 07:24:48 | 6.99 s |
| 4 | Shared web package | `npm test --workspace packages/web-shared` | 68 (6 files) | 68 | 0 | 0 | Passed | 07:24:56 | 2.17 s |
| 5 | Student app (Flutter) | `cd apps/student && flutter pub get && flutter test` | 198 | 197 | 0 | 1 | Passed | ≈07:25 | ≈37 s |
| 6 | End-to-end | `cd e2e && E2E_STUDENT_WEB=1 npx playwright test -c playwright.report.config.ts --trace off --reporter=list` | 40 | 40 | 0 | 0 | Passed (final attempt) | ≈07:29 | 2.0 min |

Notes on the commands:

- **Backend.** `npm test --workspace backend` runs `prisma generate` and then `node scripts/run-vitest.mjs run`, which prepares the isolated test database.
- **Flutter.** The start time is approximate. The Flutter log records elapsed time only; it was written between the shared web package log (07:24:58 UTC) and 07:26:04 UTC.
- **End-to-end.**
  - The repository's own command is `npm run test:e2e`. It was not used, for the reason given in Section 7.
  - `E2E_STUDENT_WEB=1` enables the opt-in Flutter web journey. Without it, that test is skipped, which is why earlier documentation lists 39 end-to-end tests.
  - `playwright.report.config.ts` was a temporary configuration file in the scratch checkout. It imported the repository's `playwright.config.ts` unchanged and only pointed Playwright at the pre-installed Chromium. It was not committed and has been deleted.

## 6. Consolidated Test Summary

| Suite | Executed | Passed | Failed | Skipped |
|---|---:|---:|---:|---:|
| Backend | 613 | 613 | 0 | 0 |
| Web (staff 57 + admin 63 + shared 68) | 188 | 188 | 0 | 0 |
| Student app (Flutter) | 198 | 197 | 0 | 1 |
| End-to-end (Playwright) | 40 | 40 | 0 | 0 |
| **Total** | **1,039** | **1,038** | **0** | **1** |

Pass rate of the tests that ran: 1,038 of 1,038 (100%). One Flutter integration test was skipped by design (Section 7).

## 7. Failed or Skipped Tests

### Skipped test

| Suite | Test | Reason (from the log) |
|---|---|---|
| Student app | `test/integration/backend_flow_test.dart`: "register → browse → quote → idempotent order → demo claim → cashier confirm → live kitchen updates → pickup" | `Skip: Set SERVE_INTEGRATION=1, SERVE_STAFF_EMAIL and SERVE_STAFF_PASSWORD (needs a backend with NODE_ENV=test and AUTH_TEST_SIGN_IN=true)`. This opt-in test needs a running backend. The same student journey is covered by the end-to-end test `student-web.spec.ts`, which passed. |

### Failed tests

No test failed in the final run of any suite.

### Failed end-to-end start-up attempts (environment, not test failures)

The run summary file records three end-to-end attempts: `e2e exit 1`, `e2e exit 1`, `e2e exit 0`. Each attempt wrote to the same log file, so **the logs of the two failed attempts were overwritten and could not be preserved**. They are described here from what was observed during the session:

1. **Attempt 1.** `npm run test:e2e -- --trace off` failed at once with npm error code 1. npm passed the arguments through two script layers and the `--trace` flag was lost, so Playwright was invoked as `playwright test off` and found no matching tests. No test executed.
2. **Attempt 2.** `npx playwright test --trace off` started, but every test failed at browser launch: `browserType.launch: Executable doesn't exist at /opt/pw-browsers/chromium_headless_shell-1194/...`. The project pins Playwright 1.56.1, whose browser build differs from the one pre-installed in the container. No application code executed in a browser.
3. **Attempt 3 (final).** The temporary configuration pointed Playwright at the installed Chromium. All 40 tests passed.

### Disclosure: screenshot steps added for the capstone report

During the final end-to-end run, the scratch checkout's copy of `e2e/tests/student-web.spec.ts` contained extra `page.screenshot(...)` calls, used to capture the screenshots in the capstone report. **No assertion, step or expectation was changed.** That modification was never committed and has been reverted.

## 8. Relevant Terminal Logs and Outputs

The excerpts below are copied from the original log files of the 29 November 2026 run. Checkout paths are shortened to `<repo-checkout>`, and lines that are not needed as evidence (deprecation warnings, server start-up output) are omitted. No secrets appear in the excerpts.

### 8.1 Run summary file (`summary.txt`)

```text
npm ci exit 0
backend exit 0
@serve/staff exit 0
@serve/admin exit 0
packages/web-shared exit 0
flutter exit 0
DONE
e2e exit 1
e2e exit 1
e2e exit 0
```

### 8.2 Backend (`backend.log`)

```text
> @serve/backend@0.1.0 test
> npm run prisma:generate && node scripts/run-vitest.mjs run
> @serve/backend@0.1.0 prisma:generate
> prisma generate
✔ Generated Prisma Client (7.10.0) to ./src/generated/prisma in 223ms
 Test Files  37 passed (37)
      Tests  613 passed (613)
   Start at  07:22:56
   Duration  107.19s (tests 85%, import 14%, transform 1%)
```

### 8.3 Staff dashboard (`_serve_staff.log`)

```text
> @serve/staff@0.1.0 test
> vitest run
 RUN  v5.0.3 <repo-checkout>/apps/staff
 Test Files  6 passed (6)
      Tests  57 passed (57)
   Start at  07:24:44
   Duration  4.12s (tests 44%, environment 32%, transform 9%, import 8%, setup 6%)
```

### 8.4 Admin portal (`_serve_admin.log`)

```text
> @serve/admin@0.1.0 test
> vitest run
 RUN  v5.0.3 <repo-checkout>/apps/admin
 Test Files  13 passed (13)
      Tests  63 passed (63)
   Start at  07:24:48
   Duration  6.99s (tests 41%, environment 39%, import 8%, setup 7%, transform 5%)
```

### 8.5 Shared web package (`packages_web-shared.log`)

```text
> @serve/web-shared@0.1.0 test
> vitest run
 RUN  v5.0.3 <repo-checkout>/packages/web-shared
 Test Files  6 passed (6)
      Tests  68 passed (68)
   Start at  07:24:56
   Duration  2.17s (environment 58%, tests 20%, setup 10%, transform 6%, import 6%)
```

### 8.6 Student app, Flutter (`flutter.log`)

```text
00:00 +0: apps/student/test/integration/backend_flow_test.dart: register → browse → quote → idempotent order → demo claim → cashier confirm → live kitchen updates → pickup
  Skip: Set SERVE_INTEGRATION=1, SERVE_STAFF_EMAIL and SERVE_STAFF_PASSWORD (needs a backend with NODE_ENV=test and AUTH_TEST_SIGN_IN=true)
...
00:37 +197 ~1: All tests passed!
```

In Flutter's output, `+197` is the number of passed tests and `~1` the number of skipped tests.

### 8.7 End-to-end, final attempt (`e2e.log`)

```text
Running 40 tests using 1 worker

  ✓ 1 tests/access-control.spec.ts:6:1 › a staff account cannot use the admin portal (2.4s)
  ✓ 2 tests/access-control.spec.ts:16:1 › an admin account is turned away from the staff dashboard (682ms)
  ✓ 3 tests/access-control.spec.ts:23:1 › a student account is turned away from both web apps (671ms)
  ✓ 4 tests/access-control.spec.ts:33:1 › only verified @srmap.edu.in accounts can sign in (38ms)
  ✓ 5 tests/access-control.spec.ts:49:1 › Google sign-in (students) redirects to Google with PKCE and the SRM domain (19ms)
  ✓ 6 tests/access-control.spec.ts:71:1 › staff and admin addresses are refused by Google sign-in (424ms)
  ✓ 7 tests/access-control.spec.ts:85:1 › students cannot use the password sign-in (135ms)
  ✓ 8 tests/auth.spec.ts:26:3 › staff › register → pending → admin approval → password sign-in with the assigned canteen (2.5s)
  ✓ 9 tests/auth.spec.ts:90:3 › staff › changes the password on the Account page; the old one stops working (2.0s)
  ✓ 10 tests/auth.spec.ts:108:3 › staff › a wrong current password is explained (1.6s)
  ✓ 11 tests/auth.spec.ts:123:3 › admin › signs in with a password; no Google option; a wrong password is refused (1.1s)
  ✓ 12 tests/auth.spec.ts:137:3 › admin › an address that was never provisioned cannot sign in (780ms)
  ✓ 13 tests/auth.spec.ts:143:3 › admin › changes the password on the Settings page (and back) (2.2s)
  ✓ 14 tests/auth.spec.ts:165:1 › staff and admins cannot sign in to each other’s portal or use each other’s APIs (1.1s)
  ✓ 15 tests/critical-flow.spec.ts:12:1 › staff onboarding → admin approval → paid order → live kitchen → pickup (7.9s)
  ✓ 16 tests/day-night.spec.ts:26:1 › admin switches a service area between its Day and Night canteens (2.8s)
  ✓ 17 tests/day-night.spec.ts:89:1 › admin uploads and replaces a Day canteen’s own payment QR (2.0s)
  ✓ 18 tests/day-night.spec.ts:121:1 › a Day canteen’s dedicated staff account sees only its canteen, with no switcher (1.5s)
  ✓ 19 tests/day-night.spec.ts:137:1 › admin schedules automatic Day/Night switching, overrides it and restores it (3.7s)
  ✓ 20 tests/operations.spec.ts:7:1 › staff menu changes reach browsing students live, with rupees stored as paise (2.2s)
  ✓ 21 tests/operations.spec.ts:63:1 › admin pauses and resumes a canteen; students are told live and orders are refused while paused (1.5s)
  ✓ 22 tests/operations.spec.ts:96:1 › admin deactivates a staff member; their dashboard locks immediately (2.8s)
  ✓ 23 tests/operations.spec.ts:115:1 › a staff member cancels a paid order before preparation; the student is refunded (5.9s)
  ✓ 24 tests/payment-queue.spec.ts:33:1 › claims reach the cashier live, oldest first; confirmed orders go to the kitchen (2.8s)
  ✓ 25 tests/payment-queue.spec.ts:97:1 › an abandoned order expires by itself and leaves the queue live (3.1s)
  ✓ 26 tests/realtime-isolation.spec.ts:8:1 › order events reach only the right staff, student and admins (2.7s)
  ✓ 27 tests/session.spec.ts:30:3 › staff session › opens the dashboard signed in, with no second login (1.3s)
  ✓ 28 tests/session.spec.ts:42:3 › staff session › keeps the session across refresh (1.5s)
  ✓ 29 tests/session.spec.ts:51:3 › staff session › logout ends the session and it is not silently restored (1.5s)
  ✓ 30 tests/session.spec.ts:62:3 › staff session › fits a smaller viewport (1.1s)
  ✓ 31 tests/session.spec.ts:69:3 › staff session › a pending staff account waits for approval (1.0s)
  ✓ 32 tests/session.spec.ts:83:3 › admin session › opens the portal from the PostgreSQL admin role, across refresh, until logout (1.5s)
  ✓ 33 tests/session.spec.ts:99:3 › one session across the SERVE web apps › an admin signed in once is recognised (and turned away) by the staff dashboard (1.5s)
  ✓ 34 tests/session.spec.ts:118:3 › one session across the SERVE web apps › old SSO links never grant access on their own (651ms)
  ✓ 35 tests/session.spec.ts:130:3 › role checks on the backend › no session → 401 everywhere that needs one (20ms)
  ✓ 36 tests/session.spec.ts:137:3 › role checks on the backend › staff cannot use admin APIs; admins cannot use staff APIs; students neither (573ms)
  ✓ 37 tests/student-web.spec.ts:21:1 › student registers, orders, pays and watches the order become ready live (27.7s)
  ✓ 38 tests/visual.spec.ts:18:1 › staff dashboard screens (3.4s)
  ✓ 39 tests/visual.spec.ts:74:1 › staff onboarding states (1.4s)
  ✓ 40 tests/visual.spec.ts:93:1 › admin portal screens (3.4s)

  40 passed (2.0m)
```

## 9. Final Testing Conclusion

- On 29 November 2026, every automated test suite in the SERVE repository was executed against a clean checkout of `main` at commit `e38de63`. **1,038 tests passed, 0 failed and 1 opt-in integration test was skipped**, out of 1,039.
- The commits added to `main` since then (`eb0437b`, `b29cb46`) change documentation only, so these results also describe the current application code.
- The repository has no CI pipeline, so this run is the only automated test evidence for this commit. Its logs are excerpted in Section 8.
- **Missing or limited evidence:**
  - The full original log files exist only in the session's temporary storage. This report keeps the relevant excerpts; the complete files are not committed to the repository.
  - The logs of the two failed end-to-end start-up attempts were overwritten (Section 7).
  - No k6 load-test scripts or outputs are in the repository, and they are not covered by this report.
  - Earlier documentation (`docs/Unbuilt Features and Implementation Gaps`) reports 613 / 188 / 197 / 39 tests "on the audited commit" without logs. The 29 November run reproduces those counts; its 40th end-to-end test is the opt-in Flutter web journey.
- These are automated tests on a local test set-up with test data and simulated payments. They show that the implemented features work as specified in the tests; they are not evidence of production use or of performance under real load.
