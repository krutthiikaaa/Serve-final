/**
 * Starts an isolated SERVE backend for the end-to-end suite:
 *   1. resets the TEST database (refuses any database not ending in `_test`),
 *   2. applies every migration and the catalogue seed,
 *   3. provisions the E2E admin (with its password) through the official
 *      admin:create script,
 *   4. runs the backend on E2E_API_PORT with CORS for the E2E frontends.
 * With E2E_WEB_ROOT set it also serves the built web apps from that folder
 * (the single-domain deployment, see start-single-domain.mjs).
 * The development database (`serve_dev`) is never touched.
 *
 * Uses `process.execPath` + local CLI entrypoints so Windows does not need
 * `npx` on PATH (spawnSync('npx') → ENOENT on many Windows setups).
 */
import { execFileSync, spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { config as loadDotenv } from 'dotenv';
import { E2E } from '../tests/support/constants.mjs';

const root = path.resolve(import.meta.dirname, '../..');
const backend = path.resolve(import.meta.dirname, '../../backend');
loadDotenv({ path: path.join(backend, '.env.test'), quiet: true });

const dbName = new URL(process.env.DATABASE_URL ?? 'postgresql://invalid/none').pathname.slice(1);
if (!dbName.endsWith('_test')) {
  console.error(
    `Refusing to reset database "${dbName}": the E2E suite only uses *_test databases.`,
  );
  process.exit(1);
}

const prismaJs = [
  path.join(backend, 'node_modules/prisma/build/index.js'),
  path.join(root, 'node_modules/prisma/build/index.js'),
].find((candidate) => existsSync(candidate));
if (!prismaJs) {
  console.error('Prisma CLI was not found in node_modules.');
  process.exit(1);
}

const tsxCli = [
  path.join(backend, 'node_modules/tsx/dist/cli.mjs'),
  path.join(root, 'node_modules/tsx/dist/cli.mjs'),
].find((candidate) => existsSync(candidate));
if (!tsxCli) {
  console.error('tsx CLI was not found in node_modules.');
  process.exit(1);
}

const singleDomain = Boolean(process.env.E2E_WEB_ROOT);
const proxyOrigin = process.env.E2E_SINGLE_DOMAIN_URL
  ? new URL(process.env.E2E_SINGLE_DOMAIN_URL).origin
  : '';
const env = {
  ...process.env,
  NODE_ENV: 'test',
  PORT: String(E2E.apiPort),
  // E2E_SINGLE_DOMAIN_URL: an https proxy in front of this backend (see
  // tests/single-domain.spec.ts); the browser's requests carry its origin.
  CORS_ORIGINS: [E2E.staffUrl, E2E.adminUrl, E2E.studentUrl, E2E.apiUrl, proxyOrigin]
    .filter(Boolean)
    .join(','),
  LOG_LEVEL: 'warn',
  // Test-only sign-in (Google cannot run in automation); refused outside NODE_ENV=test.
  AUTH_TEST_SIGN_IN: 'true',
  // A fake, test-only Google client: E2E checks the redirect to Google
  // (intercepted in the browser); no request ever reaches Google.
  GOOGLE_CLIENT_ID: 'e2e-test-client.apps.googleusercontent.com',
  GOOGLE_CLIENT_SECRET: 'e2e-test-client-secret-not-real',
  // Expiry of abandoned orders: check every 2 s so the E2E expiry flow is quick
  // (the window itself stays the default; tests move one order's deadline).
  UNPAID_ORDER_EXPIRY_CHECK_SECONDS: '2',
  STUDENT_APP_URL: singleDomain ? E2E.apiUrl : E2E.studentUrl,
  STAFF_DASHBOARD_URL: singleDomain ? `${E2E.apiUrl}/staff` : E2E.staffUrl,
  ADMIN_PORTAL_URL: singleDomain ? `${E2E.apiUrl}/admin` : E2E.adminUrl,
  ...(singleDomain ? { WEB_ROOT: process.env.E2E_WEB_ROOT } : {}),
};
const run = (args, input) =>
  execFileSync(process.execPath, args, {
    cwd: backend,
    env,
    stdio: input ? ['pipe', 'inherit', 'inherit'] : 'inherit',
    input,
  });

run(
  [prismaJs, 'db', 'execute', '--stdin'],
  'DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public;',
);
run([prismaJs, 'migrate', 'deploy']);
run([tsxCli, 'prisma/seed.ts']);
// The admin signs in with email + password; create-admin reads it from stdin.
run(
  [tsxCli, 'scripts/create-admin.ts', '--email', E2E.adminEmail, '--name', 'E2E Admin'],
  `${E2E.password}\n`,
);

const server = spawn(process.execPath, [tsxCli, 'src/server.ts'], {
  cwd: backend,
  env,
  stdio: 'inherit',
});
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.kill(signal));
server.on('exit', (code) => process.exit(code ?? 0));
