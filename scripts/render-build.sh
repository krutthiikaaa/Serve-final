#!/usr/bin/env bash
#
# Render build command for the single-domain deployment
# (https://serve-final.onrender.com serves /, /staff/, /admin/, /api and /socket.io).
#
#   Build command:  npm run build:render
#   Start command:  npm start            (unchanged)
#   Runtime env:    WEB_ROOT=/opt/render/project/src/dist/web  (see docs/deployment-render.md)
#
# What it does:
#   1. installs the pinned Flutter SDK OUTSIDE the repository checkout (so it is
#      never shipped with the app), reusing it if the same version is present;
#   2. installs all npm dependencies, including dev dependencies (TypeScript,
#      Vite and the Prisma CLI are build tools; Render may set NODE_ENV=production);
#   3. builds the backend (prisma generate + tsc) -> backend/dist;
#   4. builds the three web apps for one origin -> dist/web/{student,staff,admin}
#      (npm run build:web: same-origin API, Vite base /staff/ and /admin/);
#   5. deletes Flutter's intermediate files.
#
# It never touches the database (no migrations, no seed) and needs no secrets:
# everything in the web builds is public.
#
# Overrides (optional): FLUTTER_VERSION, SERVE_FLUTTER_DIR.
set -euo pipefail

FLUTTER_VERSION="${FLUTTER_VERSION:-3.47.9}"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SDK="${SERVE_FLUTTER_DIR:-${XDG_CACHE_HOME:-$HOME/.cache}/serve-flutter/$FLUTTER_VERSION}"

log() { printf '\n==> %s\n' "$*"; }

case "$SDK/" in
  "$ROOT"/*)
    echo "render-build: the Flutter SDK ($SDK) must be outside the repository ($ROOT)." >&2
    exit 1
    ;;
esac

# --- 1. Flutter SDK ------------------------------------------------------------
if [ -x "$SDK/bin/flutter" ] &&
  [ "$(git -C "$SDK" describe --tags --exact-match 2>/dev/null)" = "$FLUTTER_VERSION" ]; then
  log "Flutter $FLUTTER_VERSION already installed at $SDK"
else
  log "Installing Flutter $FLUTTER_VERSION into $SDK"
  rm -rf "$SDK"
  mkdir -p "$(dirname "$SDK")"
  git clone --quiet --depth 1 --branch "$FLUTTER_VERSION" \
    https://github.com/flutter/flutter.git "$SDK"
fi
export CI=true
flutter_bin="$SDK/bin/flutter"
"$flutter_bin" config --no-analytics >/dev/null
"$flutter_bin" --version

# --- 2. npm dependencies -------------------------------------------------------
cd "$ROOT"
log "Installing npm dependencies (including build tools)"
npm ci --include=dev --no-audit --no-fund

# --- 3. backend ----------------------------------------------------------------
log "Building the backend"
npm run build --workspace backend

# --- 4. web apps for one origin --------------------------------------------------
# Same origin: no API URL and the default /staff/ and /admin/ base paths, even if
# variables meant for a separate (e.g. Vercel) deployment are present.
log "Building the student, staff and admin web apps"
unset API_URL VITE_API_URL VITE_BASE VITE_BASE_PATH
FLUTTER_BIN="$flutter_bin" node scripts/build-web.mjs

# --- 5. clean up -----------------------------------------------------------------
rm -rf apps/student/build apps/student/.dart_tool

for app in student staff admin; do
  [ -f "dist/web/$app/index.html" ] || {
    echo "render-build: dist/web/$app/index.html is missing" >&2
    exit 1
  }
done
log "Build complete. Set WEB_ROOT=$ROOT/dist/web on the service."
