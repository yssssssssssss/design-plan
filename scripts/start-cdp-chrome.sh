#!/usr/bin/env bash
set -euo pipefail

usage() {
  cat <<'EOF'
Usage:
  bash scripts/start-cdp-chrome.sh [--port 9222] [--profile-dir /tmp/design-plan-cdp] [--print]

Options:
  --port <port>            Chrome DevTools remote debugging port (default: 9222)
  --profile-dir <dir>      Dedicated browser profile dir (default: /tmp/design-plan-cdp)
  --print                  Print resolved launch command without starting Chrome
  -h, --help               Show help

Notes:
  1. Start Chrome with a dedicated profile.
  2. Log into target sites manually in that Chrome window.
  3. Then run:
       pnpm run run-pipeline -- "618 海报" --driver cdp --cdp http://127.0.0.1:9222
EOF
}

PORT="9222"
PROFILE_DIR="${TMPDIR:-/tmp}/design-plan-cdp"
PRINT_ONLY="0"

while [[ $# -gt 0 ]]; do
  case "$1" in
    --port)
      PORT="${2:-}"
      shift 2
      ;;
    --profile-dir)
      PROFILE_DIR="${2:-}"
      shift 2
      ;;
    --print)
      PRINT_ONLY="1"
      shift
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    *)
      echo "Unknown argument: $1" >&2
      usage >&2
      exit 1
      ;;
  esac
done

if [[ -z "${PORT}" ]]; then
  echo "--port cannot be empty" >&2
  exit 1
fi

mkdir -p "${PROFILE_DIR}"

OS_NAME="$(uname -s)"

resolve_chrome_bin() {
  case "${OS_NAME}" in
    Darwin)
      local mac_bins=(
        "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
        "/Applications/Google Chrome Dev.app/Contents/MacOS/Google Chrome Dev"
        "/Applications/Chromium.app/Contents/MacOS/Chromium"
      )
      for bin in "${mac_bins[@]}"; do
        [[ -x "${bin}" ]] && { printf '%s\n' "${bin}"; return 0; }
      done
      ;;
    Linux)
      local linux_bins=(google-chrome google-chrome-stable chromium chromium-browser)
      for bin in "${linux_bins[@]}"; do
        if command -v "${bin}" >/dev/null 2>&1; then
          command -v "${bin}"
          return 0
        fi
      done
      ;;
  esac
  return 1
}

if ! CHROME_BIN="$(resolve_chrome_bin)"; then
  echo "Unable to find a Chrome/Chromium binary on this machine." >&2
  exit 1
fi

if [[ "${OS_NAME}" == "Darwin" ]]; then
  APP_NAME="Google Chrome"
  if [[ "${CHROME_BIN}" == *"Google Chrome Dev.app"* ]]; then
    APP_NAME="Google Chrome Dev"
  elif [[ "${CHROME_BIN}" == *"Chromium.app"* ]]; then
    APP_NAME="Chromium"
  fi
  CMD=(
    open
    -na
    "${APP_NAME}"
    --args
    "--remote-debugging-port=${PORT}"
    "--user-data-dir=${PROFILE_DIR}"
  )
else
  CMD=(
    "${CHROME_BIN}"
    "--remote-debugging-port=${PORT}"
    "--user-data-dir=${PROFILE_DIR}"
  )
fi

if [[ "${PRINT_ONLY}" == "1" ]]; then
  printf '%q ' "${CMD[@]}"
  printf '\n'
  exit 0
fi

"${CMD[@]}" >/dev/null 2>&1 &
PID=$!
disown "${PID}" 2>/dev/null || true

cat <<EOF
Started Chrome for CDP.
  pid: ${PID}
  bin: ${CHROME_BIN}
  port: ${PORT}
  profile: ${PROFILE_DIR}

Next:
  1. Use the opened Chrome window to log into target sites.
  2. Keep that window open.
  3. Run:
     pnpm run run-pipeline -- "618 海报" --driver cdp --cdp http://127.0.0.1:${PORT}
EOF
