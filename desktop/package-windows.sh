#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
STAGE_DIR="$SCRIPT_DIR/build/windows_installer_stage"
OUT_ZIP="$ROOT_DIR/GMNI-PRSM-Windows-Installer.zip"
DESKTOP_ZIP="/Users/mattpham/Desktop/GMNI-PRSM-Windows-Installer.zip"

if [[ ! -f "$ROOT_DIR/frontend/dist/index.html" ]]; then
  echo "[GMNI PRSM] frontend/dist missing; building frontend first..."
  (cd "$ROOT_DIR/frontend" && npm run build)
fi

echo "[GMNI PRSM] Packaging clean Windows 1-Click Installer / Updater zip..."
rm -rf "$STAGE_DIR"
mkdir -p "$STAGE_DIR/GMNI PRSM Installer/app_files/frontend"
mkdir -p "$STAGE_DIR/GMNI PRSM Installer/app_files/assets"
mkdir -p "$STAGE_DIR/GMNI PRSM Installer/app_files/backend"
mkdir -p "$STAGE_DIR/GMNI PRSM Installer/app_files/desktop"

# Top-level single file Alex double-clicks (works for both fresh installs & updating an old version)
cp "$SCRIPT_DIR/windows/Install GMNI PRSM.bat" "$STAGE_DIR/GMNI PRSM Installer/Install or Update GMNI PRSM (1-Click).bat"

# Silent launcher + installer/updater scripts
cp "$SCRIPT_DIR/windows/install_windows.ps1" "$STAGE_DIR/GMNI PRSM Installer/app_files/install_windows.ps1"
cp "$SCRIPT_DIR/windows/launch_hidden.vbs" "$STAGE_DIR/GMNI PRSM Installer/app_files/launch_hidden.vbs"
cp "$SCRIPT_DIR/windows/launch_app.ps1" "$STAGE_DIR/GMNI PRSM Installer/app_files/launch_app.ps1"
[[ -f "$SCRIPT_DIR/install-free-tools-windows.ps1" ]] && cp "$SCRIPT_DIR/install-free-tools-windows.ps1" "$STAGE_DIR/GMNI PRSM Installer/app_files/desktop/install-free-tools-windows.ps1"

# Compiled frontend UI (zero node_modules needed)
cp -R "$ROOT_DIR/frontend/dist" "$STAGE_DIR/GMNI PRSM Installer/app_files/frontend/dist"

# App icons
[[ -f "$ROOT_DIR/assets/icon.ico" ]] && cp "$ROOT_DIR/assets/icon.ico" "$STAGE_DIR/GMNI PRSM Installer/app_files/assets/icon.ico"
[[ -f "$ROOT_DIR/assets/icon.png" ]] && cp "$ROOT_DIR/assets/icon.png" "$STAGE_DIR/GMNI PRSM Installer/app_files/assets/icon.png"

# Standalone Python backend + requirements + .env (excluding caches, venvs, and local Mac progress DB)
cp "$ROOT_DIR/backend/server_standalone.py" "$STAGE_DIR/GMNI PRSM Installer/app_files/backend/server_standalone.py"
[[ -f "$ROOT_DIR/backend/requirements.txt" ]] && cp "$ROOT_DIR/backend/requirements.txt" "$STAGE_DIR/GMNI PRSM Installer/app_files/backend/requirements.txt"
cp -R "$ROOT_DIR/backend/app" "$STAGE_DIR/GMNI PRSM Installer/app_files/backend/app"
[[ -f "$ROOT_DIR/backend/.env" ]] && cp "$ROOT_DIR/backend/.env" "$STAGE_DIR/GMNI PRSM Installer/app_files/backend/.env"

# Bundle full bundled_tts directory (leda_ref.wav, leda_voice.safetensors, pre-baked leda/) with readable perms
if [[ -d "$ROOT_DIR/backend/bundled_tts" ]]; then
  rm -rf "$STAGE_DIR/GMNI PRSM Installer/app_files/backend/bundled_tts"
  mkdir -p "$STAGE_DIR/GMNI PRSM Installer/app_files/backend/bundled_tts"
  cp -R "$ROOT_DIR/backend/bundled_tts/." "$STAGE_DIR/GMNI PRSM Installer/app_files/backend/bundled_tts/"
  find "$STAGE_DIR/GMNI PRSM Installer/app_files/backend/bundled_tts" -type f -exec chmod 644 {} + 2>/dev/null || true
fi

# Strip Python bytecode caches and Mac .DS_Store files
find "$STAGE_DIR" -name "__pycache__" -type d -exec rm -rf {} + 2>/dev/null || true
find "$STAGE_DIR" -name "*.pyc" -delete 2>/dev/null || true
find "$STAGE_DIR" -name ".DS_Store" -delete 2>/dev/null || true

rm -f "$OUT_ZIP"
(cd "$STAGE_DIR" && zip -rq "$OUT_ZIP" "GMNI PRSM Installer")
rm -rf "$STAGE_DIR"

cp -f "$OUT_ZIP" "$DESKTOP_ZIP"

ZIP_SIZE="$(du -h "$OUT_ZIP" | awk '{print $1}')"
echo "[GMNI PRSM] Built Windows 1-Click Installer / Updater: $OUT_ZIP ($ZIP_SIZE)"
echo "[GMNI PRSM] Copied to Desktop: $DESKTOP_ZIP ($ZIP_SIZE)"
