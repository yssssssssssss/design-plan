#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

echo "[publish] build"
pnpm run build

echo "[publish] sync client/public -> dist/public"
rsync -a client/public/ dist/public/

if [[ ! -f "dist/public/index.html" ]]; then
  echo "[publish] ERROR: dist/public/index.html missing after build"
  exit 1
fi

echo "[publish] restart server on :3000"
PID=$(ps aux | grep "node dist/index.js" | grep -v grep | awk '{print $2}' | head -n 1 || true)
if [[ -n "${PID:-}" ]]; then
  kill "$PID" || true
  sleep 1
fi

NODE_ENV=production node dist/index.js
