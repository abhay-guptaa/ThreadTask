#!/usr/bin/env bash
set -euo pipefail

# Resolve project root (abs path)
PROJECT_ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$PROJECT_ROOT"

echo "[run.sh] Project root: $PROJECT_ROOT"

# Pre-flight checks
if ! command -v pipenv >/dev/null 2>&1; then
  echo "[run.sh] ERROR: pipenv is not installed. Install it with: pip install pipenv" >&2
  exit 1
fi

if ! command -v npm >/dev/null 2>&1; then
  echo "[run.sh] ERROR: npm is not installed. Install Node.js (v22+) first." >&2
  exit 1
fi

echo "[run.sh] Installing backend dependencies (pipenv)..."
pipenv install --dev

echo "[run.sh] Installing frontend dependencies (npm ci)..."
npm ci

echo "[run.sh] Building assets directory if missing..."
mkdir -p "$PROJECT_ROOT/dist/assets"

echo "[run.sh] Starting development servers (backend + frontend + assets watcher)"

# Prefer existing Makefile/serve orchestration (requires jq). Fallback if jq missing.
if command -v jq >/dev/null 2>&1; then
  # Use the built-in serve orchestrator without Temporal
  npm run serve -- --no-temporal
else
  echo "[run.sh] 'jq' not found; using fallback to start processes individually."
  echo "[run.sh] TIP: brew install jq  (for macOS)"

  # Start assets watcher
  npm run serve:assets &

  # Start frontend dev server
  npm run serve:frontend &

  # Start backend (gunicorn auto-reload)
  (cd "$PROJECT_ROOT/src/apps/backend" && pipenv run gunicorn -c gunicorn_config.py --reload server:app) &

  # Trap to cleanup on exit
  PIDS=$(jobs -p)
  trap "echo '[run.sh] Stopping...'; kill $PIDS 2>/dev/null || true" EXIT INT TERM
  wait
fi


