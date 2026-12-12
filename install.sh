#!/bin/bash
# moonlit – installs the gothic little "today" card for the Übersicht desktop.
#   curl -fsSL https://raw.githubusercontent.com/Experience4793/moonlit-widget/main/install.sh | bash
# Run it again any time to update; your settings (config.env) are kept.
set -euo pipefail

REPO="Experience4793/moonlit-widget"
UB_VERSION="1.6.82"
UB_SHA256="39db5e0abf03f6390992511c946c19b97a89f84ebe2ac87219ebf921fffb972b"
WIDGETS="${HOME}/Library/Application Support/Übersicht/widgets"
DEST="${WIDGETS}/moonlit.widget"

say() { printf '\033[1m☾\033[0m %s\n' "$*"; }
ask() { # ask "question" default -> answer (reads the keyboard even when piped from curl)
  local a=""
  if { : < /dev/tty; } 2>/dev/null; then printf '  %s ' "$1" > /dev/tty; read -r a < /dev/tty || true; fi
  printf %s "${a:-$2}"
}

[ "$(uname)" = Darwin ] || { echo "moonlit only runs on macOS."; exit 1; }
TMP=$(mktemp -d); trap 'rm -rf "${TMP}"' EXIT

# 1. Übersicht (the free app that draws widgets on the desktop)
APP=""
for d in /Applications "${HOME}/Applications"; do [ -d "${d}/Übersicht.app" ] && APP="${d}/Übersicht.app"; done
if [ -z "${APP}" ]; then
  say "installing Übersicht ${UB_VERSION}…"
  curl -fsSL -o "${TMP}/ub.zip" "https://tracesof.net/uebersicht/releases/Uebersicht-${UB_VERSION}.app.zip"
  echo "${UB_SHA256}  ${TMP}/ub.zip" | shasum -a 256 -c - >/dev/null || { echo "download check failed, stopping."; exit 1; }
  TARGET=/Applications; [ -w "${TARGET}" ] || { TARGET="${HOME}/Applications"; mkdir -p "${TARGET}"; }
  ditto -x -k "${TMP}/ub.zip" "${TARGET}"
  APP="${TARGET}/Übersicht.app"
fi

# 2. the widget
say "fetching moonlit…"
curl -fsSL "https://codeload.github.com/${REPO}/tar.gz/refs/heads/main" | tar -xz -C "${TMP}"
SRC=$(find "${TMP}" -maxdepth 2 -type d -name moonlit.widget | head -1)
mkdir -p "${DEST}"
rsync -a --exclude config.env "${SRC}/" "${DEST}/"
chmod +x "${DEST}/cal" "${DEST}/run.sh"
xattr -dr com.apple.quarantine "${DEST}" 2>/dev/null || true

# 3. settings, asked only the first time
if [ ! -f "${DEST}/config.env" ]; then
  NAME=$(ask "what should it call you? (enter to skip)" "")
  CITY=$(ask "which city for the weather? [Stockholm]" "Stockholm")
  sed -e "s|^NAME=\"\"|NAME=\"${NAME//[\"\\|]/}\"|" -e "s|^CITY=\"Stockholm\"|CITY=\"${CITY//[\"\\|]/}\"|" \
    "${DEST}/config.example.env" > "${DEST}/config.env"
fi

# 4. go
open -a "${APP}"
say "done! the card appears on your desktop in a few seconds."
echo "  · drag it anywhere, it remembers the spot"
echo "  · click Allow when macOS asks about your calendar"
echo "  · Übersicht menu bar icon → Launch Übersicht when I log in"
echo "  · settings: ${DEST}/config.env"
