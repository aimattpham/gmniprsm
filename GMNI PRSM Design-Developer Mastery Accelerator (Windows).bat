@echo off
title GMNI PRSM Design/Developer Mastery Accelerator
cd /d "%~dp0"
set "GMNI_CLOUD_ONLY=1"
echo Starting GMNI PRSM Design/Developer Mastery Accelerator (100%% Cloud AI Mode)...

if exist "desktop\node_modules\.bin\electron.cmd" (
  start "" "desktop\node_modules\.bin\electron.cmd" "desktop\main.js"
  exit /b 0
)

rem No Electron install found: run the local backend and open the browser UI.
rem Prefer the py launcher (py -3); the bare "python" command can be the
rem Microsoft Store stub on fresh Windows installs, so it is only a fallback.
set "PY_CMD="
where py >nul 2>nul && set "PY_CMD=py -3"
if not defined PY_CMD (
  where python >nul 2>nul && set "PY_CMD=python"
)
if not defined PY_CMD (
  echo Python 3 was not found. Install it from https://www.python.org/downloads/ ^(check "py launcher"^), then run this again.
  pause
  exit /b 1
)

start "" /B %PY_CMD% backend\server_standalone.py

rem Wait until the backend actually answers /api/health (max ~30 seconds)
rem instead of guessing with a fixed sleep.
powershell -NoProfile -Command "$deadline = (Get-Date).AddSeconds(30); while ((Get-Date) -lt $deadline) { try { $r = Invoke-WebRequest -UseBasicParsing -TimeoutSec 2 http://127.0.0.1:8430/api/health; if ($r.StatusCode -eq 200) { exit 0 } } catch { }; Start-Sleep -Milliseconds 500 }; exit 1"
if errorlevel 1 (
  echo Backend did not answer within 30 seconds. Opening the page anyway; refresh once it is up.
  echo If it never loads, check that Python 3 is really installed ^(py -3 --version^).
)

start "" "http://127.0.0.1:8430"
exit /b 0
