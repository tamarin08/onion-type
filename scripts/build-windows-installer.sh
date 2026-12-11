#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

# Build the exact standalone server shipped with the app. The packaging hook
# excludes .env files, previous installers, and resolves traced symlinks.
npm run build
node scripts/make-desktop-icon.cjs

runner=()
if [[ "$(uname -s)" == "Linux" ]]; then
  if ! command -v wine >/dev/null 2>&1; then
    echo "Wine (32-bit and 64-bit) is required to cross-build the Windows installer." >&2
    exit 1
  fi
  export WINEPREFIX="${WINEPREFIX:-$HOME/.wine-onion-builder}"
  export WINEARCH="${WINEARCH:-win64}"
  export WINEDEBUG="${WINEDEBUG:--all}"
  mkdir -p "$WINEPREFIX"
  if [[ -z "${DISPLAY:-}" ]] && command -v xvfb-run >/dev/null 2>&1; then
    runner=(xvfb-run -a)
  fi
fi
export CSC_IDENTITY_AUTO_DISCOVERY=false
"${runner[@]}" npx electron-builder --win nsis --x64 --publish never --config electron-builder.config.cjs
mkdir -p public/downloads
cp "release/Onion-Type-Setup.exe" "public/downloads/Onion-Type-Setup.exe"
printf '\nWindows installer ready: public/downloads/Onion-Type-Setup.exe\n'
