#!/bin/bash
set -euo pipefail

echo "[harness-init] project=$(pwd)"

if command -v node >/dev/null 2>&1; then
  echo "[harness-init] node=$(node -v)"
else
  echo "[harness-init] WARN node missing"
fi

if command -v pnpm >/dev/null 2>&1; then
  echo "[harness-init] pnpm=$(pnpm -v)"
else
  echo "[harness-init] WARN pnpm missing"
fi

if command -v npm >/dev/null 2>&1; then
  echo "[harness-init] npm=$(npm -v)"
else
  echo "[harness-init] WARN npm missing"
fi

if command -v agent-browser >/dev/null 2>&1; then
  echo "[harness-init] agent-browser=present"
else
  echo "[harness-init] WARN agent-browser missing"
fi

if [ -f "$HOME/.openclaw/openclaw.json" ]; then
  echo "[harness-init] openclaw-config=present"
else
  echo "[harness-init] WARN openclaw-config missing"
fi

exit 0
