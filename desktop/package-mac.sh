#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
APP_NAME="GMNI PRSM Design-Developer Mastery Accelerator"
APP_OUT="$ROOT_DIR/${APP_NAME}.app"
OLD_APP_OUT="$ROOT_DIR/ALX Career Studio.app"
PREV_APP_OUT="$ROOT_DIR/Gemini Prism - Alex's Design Career HQ.app"
STAGE_APP="$SCRIPT_DIR/build/GMNI_PRSM_stage.app"

# Locate local Electron arm64 binary (reuses local cache if present)
ELECTRON_APP=""
for candidate in \
  "$SCRIPT_DIR/node_modules/electron/dist/Electron.app" \
  "/Users/mattpham/Desktop/AI Apps/MvttGPT/desktop/node_modules/electron/dist/Electron.app"
do
  if [[ -f "$candidate/Contents/Info.plist" ]]; then
    ELECTRON_APP="$candidate"
    break
  fi
done

if [[ -z "$ELECTRON_APP" ]]; then
  echo "Error: Electron.app not found locally. Run npm install in desktop/ first."
  exit 1
fi

mkdir -p "$SCRIPT_DIR/build"

# Build AppIcon.icns if assets/icon.png exists
if [[ -f "$ROOT_DIR/assets/icon.png" ]]; then
  ICONSET="$SCRIPT_DIR/build/icon.iconset"
  rm -rf "$ICONSET"
  mkdir -p "$ICONSET"
  ICON_SRC="$ROOT_DIR/assets/icon.png"
  sips -z 16 16     "$ICON_SRC" --out "$ICONSET/icon_16x16.png" >/dev/null
  sips -z 32 32     "$ICON_SRC" --out "$ICONSET/icon_16x16@2x.png" >/dev/null
  sips -z 32 32     "$ICON_SRC" --out "$ICONSET/icon_32x32.png" >/dev/null
  sips -z 64 64     "$ICON_SRC" --out "$ICONSET/icon_32x32@2x.png" >/dev/null
  sips -z 128 128   "$ICON_SRC" --out "$ICONSET/icon_128x128.png" >/dev/null
  sips -z 256 256   "$ICON_SRC" --out "$ICONSET/icon_128x128@2x.png" >/dev/null
  sips -z 256 256   "$ICON_SRC" --out "$ICONSET/icon_256x256.png" >/dev/null
  sips -z 512 512   "$ICON_SRC" --out "$ICONSET/icon_256x256@2x.png" >/dev/null
  sips -z 512 512   "$ICON_SRC" --out "$ICONSET/icon_512x512.png" >/dev/null
  sips -z 1024 1024 "$ICON_SRC" --out "$ICONSET/icon_512x512@2x.png" >/dev/null
  iconutil -c icns "$ICONSET" -o "$SCRIPT_DIR/build/AppIcon.icns" 2>/dev/null || true
fi

echo "[GMNI PRSM] Assembling native macOS app at $APP_OUT..."
rm -rf "$STAGE_APP"
/usr/bin/ditto "$ELECTRON_APP" "$STAGE_APP"

mv "$STAGE_APP/Contents/MacOS/Electron" "$STAGE_APP/Contents/MacOS/${APP_NAME}"
PLIST="$STAGE_APP/Contents/Info.plist"
plutil -replace CFBundleName -string "${APP_NAME}" "$PLIST"
plutil -replace CFBundleDisplayName -string "${APP_NAME}" "$PLIST"
plutil -replace CFBundleExecutable -string "${APP_NAME}" "$PLIST"
plutil -replace CFBundleIdentifier -string "com.geminiprism.careerhq" "$PLIST"
plutil -replace CFBundleShortVersionString -string "2.0.0" "$PLIST"
plutil -replace CFBundleVersion -string "2.0.0" "$PLIST"

if [[ -f "$SCRIPT_DIR/build/AppIcon.icns" ]]; then
  plutil -replace CFBundleIconFile -string "AppIcon.icns" "$PLIST"
  rm -f "$STAGE_APP/Contents/Resources/electron.icns"
  cp "$SCRIPT_DIR/build/AppIcon.icns" "$STAGE_APP/Contents/Resources/AppIcon.icns"
fi

# Rename Electron Helpers
FW_DIR="$STAGE_APP/Contents/Frameworks"
for suffix in "" " (GPU)" " (Plugin)" " (Renderer)"; do
  OLD_NAME="Electron Helper${suffix}"
  NEW_NAME="${APP_NAME} Helper${suffix}"
  OLD_HELPER="$FW_DIR/${OLD_NAME}.app"
  NEW_HELPER="$FW_DIR/${NEW_NAME}.app"
  if [[ -d "$OLD_HELPER" ]]; then
    mv "$OLD_HELPER/Contents/MacOS/${OLD_NAME}" "$OLD_HELPER/Contents/MacOS/${NEW_NAME}"
    HPLIST="$OLD_HELPER/Contents/Info.plist"
    plutil -replace CFBundleName -string "${NEW_NAME}" "$HPLIST" 2>/dev/null || true
    plutil -replace CFBundleDisplayName -string "${NEW_NAME}" "$HPLIST" 2>/dev/null || true
    plutil -replace CFBundleExecutable -string "${NEW_NAME}" "$HPLIST" 2>/dev/null || true
    mv "$OLD_HELPER" "$NEW_HELPER"
  fi
done

rm -f "$STAGE_APP/Contents/Resources/default_app.asar"
mkdir -p "$STAGE_APP/Contents/Resources/app"
cp "$SCRIPT_DIR/main.js" "$STAGE_APP/Contents/Resources/app/main.js"
cp "$SCRIPT_DIR/preload.js" "$STAGE_APP/Contents/Resources/app/preload.js"

# Bundle full bundled_tts directory (leda_ref.wav, leda_voice.safetensors, pre-baked leda/) into macOS .app Resources
if [[ -d "$ROOT_DIR/backend/bundled_tts" ]]; then
  rm -rf "$STAGE_APP/Contents/Resources/bundled_tts"
  mkdir -p "$STAGE_APP/Contents/Resources/bundled_tts"
  cp -R "$ROOT_DIR/backend/bundled_tts/." "$STAGE_APP/Contents/Resources/bundled_tts/"
fi
cat > "$STAGE_APP/Contents/Resources/app/package.json" <<'JSON'
{
  "name": "gemini-prism-career-hq",
  "productName": "GMNI PRSM Design/Developer Mastery Accelerator",
  "version": "2.0.0",
  "main": "main.js"
}
JSON

xattr -cr "$STAGE_APP"
for fw in "$FW_DIR"/*.framework "$FW_DIR"/*.app; do
  [[ -e "$fw" ]] && codesign --force --deep --sign - "$fw"
done
codesign --force --deep --sign - "$STAGE_APP"
codesign --verify --deep --strict "$STAGE_APP"

rm -rf "$APP_OUT"
rm -rf "$OLD_APP_OUT"
rm -rf "$PREV_APP_OUT"
mv "$STAGE_APP" "$APP_OUT"
touch "$APP_OUT"
echo "[GMNI PRSM] Built & signed: $APP_OUT"

# Automatically keep the Windows 1-Click Installer zip in sync on every build
if [[ -f "$SCRIPT_DIR/package-windows.sh" ]]; then
  bash "$SCRIPT_DIR/package-windows.sh"
fi
