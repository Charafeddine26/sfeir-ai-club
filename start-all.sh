#!/usr/bin/env bash
#
# start-all.sh — bring up the whole Club Archive stack with one command:
#   1. Docker daemon + Postgres (pgvector) container
#   2. RAISE-LLM-CLIENT proxy (OpenAI-compatible sidecar)
#   3. The Next.js app (dev server)
#
# The app runs in the foreground; press Ctrl+C to stop it and the script will
# shut the RAISE proxy back down. The Postgres container is left running
# (persistent) — stop it with `docker compose down` when you're done.
#
# Env knobs (all optional):
#   PROVIDER=raise     force LLM_PROVIDER for the app (default: whatever .env says)
#   RAISE_DIR=../foo   path to the RAISE-LLM-CLIENT checkout (default: ../RAISE-LLM-CLIENT)
#   RAISE_PORT=8787    port the RAISE proxy listens on
#   APP_PORT=3000      port the Next.js app listens on
#   SKIP_RAISE=1       don't start the RAISE proxy
#   SKIP_SEED=1        never seed (default: seed only when the DB is empty)
#   NO_APP=1           bring up deps (db + RAISE) but don't start the app (then exit)
#
set -euo pipefail

# --- resolve repo root (so the script works from anywhere) ---
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
cd "$REPO_ROOT"

RAISE_DIR="${RAISE_DIR:-$REPO_ROOT/../RAISE-LLM-CLIENT}"
RAISE_PORT="${RAISE_PORT:-8787}"
APP_PORT="${APP_PORT:-3000}"

# --- pretty logging ---
if [ -t 1 ]; then B=$'\033[1m'; G=$'\033[32m'; Y=$'\033[33m'; R=$'\033[31m'; X=$'\033[0m'; else B=; G=; Y=; R=; X=; fi
say()  { echo "${B}${G}▶ $*${X}"; }
warn() { echo "${B}${Y}⚠ $*${X}"; }
die()  { echo "${B}${R}✖ $*${X}" >&2; exit 1; }

RAISE_PID=""
cleanup() {
  if [ -n "$RAISE_PID" ] && kill -0 "$RAISE_PID" 2>/dev/null; then
    say "Stopping RAISE proxy (pid $RAISE_PID)…"
    pkill -P "$RAISE_PID" 2>/dev/null || true   # children (tsx watch spawns node)
    kill "$RAISE_PID" 2>/dev/null || true
  fi
}
trap cleanup EXIT INT TERM

# --- 1. Docker daemon ---
say "Checking Docker…"
if ! docker info >/dev/null 2>&1; then
  warn "Docker daemon not running — launching Docker Desktop…"
  open -a Docker 2>/dev/null || die "Could not launch Docker. Start it manually and re-run."
  for i in $(seq 1 60); do
    docker info >/dev/null 2>&1 && break
    sleep 2
  done
  docker info >/dev/null 2>&1 || die "Docker did not come up in time."
fi
say "Docker is up."

# --- 2. Postgres container ---
say "Starting Postgres (pgvector) container…"
docker compose up -d db
DB_CID="$(docker compose ps -q db)"
[ -n "$DB_CID" ] || die "db container did not start."
say "Waiting for Postgres to accept connections…"
for i in $(seq 1 30); do
  docker exec "$DB_CID" pg_isready -U postgres >/dev/null 2>&1 && break
  sleep 1
done
docker exec "$DB_CID" pg_isready -U postgres >/dev/null 2>&1 || die "Postgres never became ready."
say "Postgres ready."

# --- 3. Schema + seed ---
say "Applying schema (db:push)…"
npm run db:push >/dev/null

if [ "${SKIP_SEED:-}" = "1" ]; then
  warn "SKIP_SEED=1 — not seeding."
else
  # Seed only when the archive is empty, so re-runs don't duplicate demo data.
  COUNT="$(docker exec "$DB_CID" psql -U postgres -d clubarchive -tAc \
            'select count(*) from episodes' 2>/dev/null || echo 0)"
  COUNT="$(echo "$COUNT" | tr -d '[:space:]')"
  if [ "${COUNT:-0}" = "0" ]; then
    say "Empty database — loading demo data (seed)…"
    npm run seed
  else
    say "Database already has $COUNT episodes — skipping seed."
  fi
fi

# --- 4. RAISE proxy ---
if [ "${SKIP_RAISE:-}" = "1" ]; then
  warn "SKIP_RAISE=1 — not starting the RAISE proxy."
elif curl -s -o /dev/null "http://127.0.0.1:${RAISE_PORT}/v1/models" 2>/dev/null; then
  say "RAISE proxy already running on port ${RAISE_PORT}."
elif [ ! -d "$RAISE_DIR" ]; then
  warn "RAISE client not found at $RAISE_DIR — skipping (set RAISE_DIR=... to point at it)."
else
  say "Starting RAISE proxy from $RAISE_DIR …"
  ( cd "$RAISE_DIR" && npm run dev >"$REPO_ROOT/.raise.log" 2>&1 ) &
  RAISE_PID=$!
  say "Waiting for RAISE proxy on port ${RAISE_PORT} (logs: .raise.log)…"
  UP=""
  for i in $(seq 1 30); do
    if curl -s -o /dev/null "http://127.0.0.1:${RAISE_PORT}/v1/models" 2>/dev/null; then UP=1; break; fi
    kill -0 "$RAISE_PID" 2>/dev/null || { warn "RAISE process exited early — see .raise.log"; RAISE_PID=""; break; }
    sleep 1
  done
  [ -n "$UP" ] && say "RAISE proxy ready." || warn "RAISE not confirmed on ${RAISE_PORT} (it may need login — check .raise.log). Continuing."
fi

# --- 5. The app ---
if [ "${NO_APP:-}" = "1" ]; then
  say "NO_APP=1 — dependencies are up; not starting the app."
  say "  DB:    localhost:5433   RAISE: 127.0.0.1:${RAISE_PORT}"
  # keep RAISE alive if we started it: detach so the EXIT trap doesn't kill it
  [ -n "$RAISE_PID" ] && { disown "$RAISE_PID" 2>/dev/null || true; RAISE_PID=""; warn "RAISE left running (pid detached); stop it with: pkill -f RAISE-LLM-CLIENT"; }
  exit 0
fi

say "Starting the app on http://localhost:${APP_PORT} …  (Ctrl+C to stop)"
if [ -n "${PROVIDER:-}" ]; then
  say "Forcing LLM_PROVIDER=$PROVIDER for the app."
  exec env "LLM_PROVIDER=$PROVIDER" npm run dev -- -p "$APP_PORT"
else
  exec npm run dev -- -p "$APP_PORT"
fi
