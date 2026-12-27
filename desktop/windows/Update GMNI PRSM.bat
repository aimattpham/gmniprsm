@echo off
title GMNI PRSM Update
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0update_existing.ps1"
set "result=%errorlevel%"
echo.
if not "%result%"=="0" (
  echo Update did not complete. Review the message above.
) else (
  echo Update finished.
)
pause
exit /b %result%
