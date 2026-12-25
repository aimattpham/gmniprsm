#!/usr/bin/env bash
set -euo pipefail

echo ""
echo "=========================================================="
echo "  GMNI PRSM - Automatic Free Software Installer"
echo "=========================================================="
echo ""

if command -v brew >/dev/null 2>&1; then
  echo "Homebrew detected! Automatically installing free desktop apps..."
  brew install node git || true
  brew install --cask visual-studio-code github blender figma || true
  echo ""
  echo "Homebrew installs complete!"
else
  echo "Homebrew not found. Opening official free download pages in your browser..."
  open "https://code.visualstudio.com"
  open "https://nodejs.org"
  open "https://desktop.github.com"
  open "https://www.blender.org"
  open "https://www.figma.com/downloads/"
fi

echo ""
echo "Opening DaVinci Resolve Free & Cavalry Free official download pages..."
open "https://www.blackmagicdesign.com/products/davinciresolve"
open "https://cavalry.scenegroup.co/"

echo "Done! Return to GMNI PRSM and click 'Refresh Status' in Tools & Live Apps."
