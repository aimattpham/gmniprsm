@echo off
title Installing GMNI PRSM Design/Developer Mastery Accelerator
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0app_files\install_windows.ps1"
if errorlevel 1 (
  echo.
  echo Setup encountered an issue. Please review the message above.
  pause
)
