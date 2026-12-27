@echo off
title GMNI PRSM - 1-Click Installer / Updater
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0app_files\install_windows.ps1"
if errorlevel 1 (
  echo.
  echo Setup encountered an issue. Please review the message above.
  pause
)
