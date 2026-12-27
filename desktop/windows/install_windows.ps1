$ErrorActionPreference = "Stop"

Write-Host ""
Write-Host "==================================================================" -ForegroundColor Magenta
Write-Host "  GMNI PRSM - 1-Click Installer / In-Place Updater (Windows)      " -ForegroundColor White
Write-Host "==================================================================" -ForegroundColor Magenta
Write-Host ""

$InstallerDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$PayloadDir = Join-Path $InstallerDir "app_files"
if (-not (Test-Path $PayloadDir)) {
  $PayloadDir = $InstallerDir
}

$AppDisplayName = "GMNI PRSM Design/Developer Mastery Accelerator"
$DefaultInstallDir = Join-Path $env:LOCALAPPDATA "Programs\GMNI PRSM"
$LegacyInstallDir = Join-Path $env:LOCALAPPDATA "GMNI PRSM"
$DDownloadsInstallDir = "D:\Downloads\GMNI PRSM"

# Auto-detect existing installation so updates happen cleanly IN PLACE with 1 click
$IsUpdate = $false
$MigrateFromLegacy = $false
if (Test-Path (Join-Path $DDownloadsInstallDir "backend\server_standalone.py")) {
  $InstallDir = $DDownloadsInstallDir
  $IsUpdate = $true
  Write-Host "Detected existing install on D:\ — updating IN PLACE!" -ForegroundColor Green
} elseif (Test-Path (Join-Path $DefaultInstallDir "backend\server_standalone.py")) {
  $InstallDir = $DefaultInstallDir
  $IsUpdate = $true
  Write-Host "Detected existing install in Programs — updating IN PLACE!" -ForegroundColor Green
} elseif (Test-Path (Join-Path $LegacyInstallDir "backend\server_standalone.py")) {
  $InstallDir = $DefaultInstallDir
  $IsUpdate = $true
  $MigrateFromLegacy = $true
  Write-Host "Detected legacy install — migrating progress to Programs & updating!" -ForegroundColor Green
} else {
  $InstallDir = $DefaultInstallDir
  Write-Host "Fresh install target: $InstallDir" -ForegroundColor Cyan
}

$TtsCacheDir = Join-Path $InstallDir "tts_cache"
$HfCacheDir = Join-Path $TtsCacheDir "huggingface"
$HfHubDir = Join-Path $HfCacheDir "hub"

function Invoke-NativeSafe {
  param([scriptblock]$Action)
  $prevEAP = $ErrorActionPreference
  $ErrorActionPreference = "Continue"
  try {
    & $Action
  } finally {
    $ErrorActionPreference = $prevEAP
  }
}

function Refresh-SessionPath {
  $machinePath = [System.Environment]::GetEnvironmentVariable("Path", "Machine")
  $userPath = [System.Environment]::GetEnvironmentVariable("Path", "User")
  $parts = @()
  if ($machinePath) { $parts += $machinePath.TrimEnd(";") }
  if ($userPath) { $parts += $userPath.TrimEnd(";") }
  $env:PATH = ($parts -join ";")
}

function Find-Python3Exe {
  # Strictly prefer Python 3.12 -> 3.11 -> 3.10 for guaranteed Windows CPU PyTorch & tokenizers wheels
  $pyLauncher = Get-Command py -ErrorAction SilentlyContinue
  if ($pyLauncher -and ($pyLauncher.Source -notlike "*WindowsApps*")) {
    foreach ($verTag in @("-3.12", "-3.11", "-3.10")) {
      try {
        $resolved = ""
        Invoke-NativeSafe {
          $script:resolved = (& $pyLauncher.Source $verTag -c "import sys; print(sys.executable)" 2>$null | Select-Object -Last 1)
        }
        if ($LASTEXITCODE -eq 0 -and $resolved) {
          $resolved = $resolved.Trim()
          if ((Test-Path $resolved) -and ($resolved -notlike "*WindowsApps*")) {
            return $resolved
          }
        }
      } catch {}
    }
  }

  $orderedGlobs = @(
    "$env:LOCALAPPDATA\Programs\Python\Python312\python.exe",
    "$env:ProgramFiles\Python312\python.exe",
    "$env:LOCALAPPDATA\Programs\Python\Python311\python.exe",
    "$env:ProgramFiles\Python311\python.exe",
    "$env:LOCALAPPDATA\Programs\Python\Python310\python.exe",
    "$env:ProgramFiles\Python310\python.exe"
  )
  foreach ($cand in $orderedGlobs) {
    if ($cand -and (Test-Path $cand)) {
      return $cand
    }
  }

  # Fallback: check python on PATH only if it is 3.10, 3.11, or 3.12
  $pyCmd = Get-Command python -ErrorAction SilentlyContinue
  if ($pyCmd -and ($pyCmd.Source -notlike "*WindowsApps*")) {
    try {
      $ver = ""
      Invoke-NativeSafe {
        $script:ver = (& $pyCmd.Source --version 2>$null | Select-Object -First 1)
      }
      if ($LASTEXITCODE -eq 0 -and ($ver -match "^Python 3\.(10|11|12)\b")) {
        return $pyCmd.Source
      }
    } catch {}
  }

  return $null
}

function Test-VenvHealthy {
  param([string]$VenvPythonPath)
  if (-not (Test-Path $VenvPythonPath)) { return $false }
  try {
    $ver = ""
    Invoke-NativeSafe {
      $script:ver = (& $VenvPythonPath --version 2>$null | Select-Object -First 1)
    }
    return ($LASTEXITCODE -eq 0 -and ($ver -match "^Python 3\.(10|11|12)\b"))
  } catch {
    return $false
  }
}

# 1. Stop any running GMNI PRSM server & Edge app-profile windows + preserve all user data
Write-Host "[1/7] Stopping old GMNI PRSM processes & preserving saved data..." -ForegroundColor Cyan
try {
  $procs = Get-CimInstance Win32_Process | Where-Object {
    ($_.CommandLine -like "*server_standalone.py*") -or
    ($_.CommandLine -like "*127.0.0.1:8430*") -or
    ($_.CommandLine -like "*app_window_profile*" -and $_.CommandLine -like "*GMNI*")
  }
  foreach ($p in $procs) {
    Stop-Process -Id $p.ProcessId -Force -ErrorAction SilentlyContinue
  }
  Start-Sleep -Milliseconds 600
} catch {}

# Clean up accidental Edge-created D:\Downloads\GMNI folder if it isn't a real backend
$AccidentalEdgeDir = "D:\Downloads\GMNI"
if ((Test-Path $AccidentalEdgeDir) -and (-not (Test-Path (Join-Path $AccidentalEdgeDir "backend\server_standalone.py")))) {
  Remove-Item $AccidentalEdgeDir -Recurse -Force -ErrorAction SilentlyContinue
}

$DataRoot = if ($MigrateFromLegacy) { $LegacyInstallDir } else { $InstallDir }
$SavedDataBackup = Join-Path $env:TEMP ("gmni_prsm_backup_" + [DateTimeOffset]::UtcNow.ToUnixTimeSeconds())
New-Item -ItemType Directory -Path $SavedDataBackup -Force | Out-Null
$HasBackup = $false

$BackupPairs = @(
  @{ Src = Join-Path $DataRoot "backend\data"; Name = "data" },
  @{ Src = Join-Path $DataRoot "backend\studio_progress.db"; Name = "studio_progress.db" },
  @{ Src = Join-Path $DataRoot "backend\uploads"; Name = "uploads" },
  @{ Src = Join-Path $DataRoot "backend\cache\tts"; Name = "tts_runtime_cache" }
)
foreach ($pair in $BackupPairs) {
  if (Test-Path $pair.Src) {
    $HasBackup = $true
    Copy-Item $pair.Src (Join-Path $SavedDataBackup $pair.Name) -Recurse -Force
  }
}

$ExistingVenv = Join-Path $InstallDir "backend\.venv"
$BackupVenvPath = $null
if (Test-VenvHealthy (Join-Path $ExistingVenv "Scripts\python.exe")) {
  Write-Host "      Preserving healthy Python 3.10-3.12 virtual environment..." -ForegroundColor Green
  $BackupVenvPath = Join-Path $SavedDataBackup ".venv"
  try {
    Move-Item -Path $ExistingVenv -Destination $BackupVenvPath -Force
  } catch {
    $BackupVenvPath = $null
  }
}

# 2. Copy fresh app payload into $InstallDir (leaving tts_cache and app_window_profile untouched)
Write-Host "[2/7] Installing fresh app files into $InstallDir ..." -ForegroundColor Cyan
New-Item -ItemType Directory -Path $InstallDir -Force | Out-Null

foreach ($item in @("backend", "frontend", "assets", "desktop", "launch_hidden.vbs", "launch_app.ps1")) {
  $src = Join-Path $PayloadDir $item
  $dst = Join-Path $InstallDir $item
  if (Test-Path $src) {
    if (Test-Path $dst) {
      Remove-Item $dst -Recurse -Force -ErrorAction SilentlyContinue
    }
    Copy-Item $src $dst -Recurse -Force
  }
}

# Restore preserved progress DB, uploads, runtime TTS cache, and .venv
if ($HasBackup) {
  Write-Host "      Restoring your saved progress & cached audio..." -ForegroundColor Green
  $bakData = Join-Path $SavedDataBackup "data"
  if (Test-Path $bakData) {
    New-Item -ItemType Directory -Path (Join-Path $InstallDir "backend\data") -Force | Out-Null
    Copy-Item (Join-Path $bakData "*") (Join-Path $InstallDir "backend\data") -Recurse -Force -ErrorAction SilentlyContinue
  }
  $bakLegacyDb = Join-Path $SavedDataBackup "studio_progress.db"
  if (Test-Path $bakLegacyDb) {
    Copy-Item $bakLegacyDb (Join-Path $InstallDir "backend\studio_progress.db") -Force
  }
  $bakUploads = Join-Path $SavedDataBackup "uploads"
  if (Test-Path $bakUploads) {
    New-Item -ItemType Directory -Path (Join-Path $InstallDir "backend\uploads") -Force | Out-Null
    Copy-Item (Join-Path $bakUploads "*") (Join-Path $InstallDir "backend\uploads") -Recurse -Force -ErrorAction SilentlyContinue
  }
  $bakTts = Join-Path $SavedDataBackup "tts_runtime_cache"
  if (Test-Path $bakTts) {
    New-Item -ItemType Directory -Path (Join-Path $InstallDir "backend\cache\tts") -Force | Out-Null
    Copy-Item (Join-Path $bakTts "*") (Join-Path $InstallDir "backend\cache\tts") -Recurse -Force -ErrorAction SilentlyContinue
  }
}
if ($BackupVenvPath -and (Test-Path $BackupVenvPath)) {
  $TargetVenv = Join-Path $InstallDir "backend\.venv"
  if (Test-Path $TargetVenv) { Remove-Item $TargetVenv -Recurse -Force -ErrorAction SilentlyContinue }
  Move-Item -Path $BackupVenvPath -Destination $TargetVenv -Force
}
Remove-Item $SavedDataBackup -Recurse -Force -ErrorAction SilentlyContinue

# Create local 1-click launcher & uninstaller inside InstallDir
$LocalBat = Join-Path $InstallDir "Launch GMNI PRSM.bat"
@"
@echo off
wscript.exe "%~dp0launch_hidden.vbs"
"@ | Set-Content -Path $LocalBat -Encoding ASCII

$UninstallBat = Join-Path $InstallDir "Uninstall GMNI PRSM.bat"
@"
@echo off
echo Removing GMNI PRSM shortcuts and stopping background server...
powershell -NoProfile -Command "Get-CimInstance Win32_Process | Where-Object { `$_.CommandLine -like '*server_standalone.py*' } | ForEach-Object { Stop-Process -Id `$_.ProcessId -Force -ErrorAction SilentlyContinue }"
del /f /q "%USERPROFILE%\Desktop\$AppDisplayName.lnk" 2>nul
rmdir /s /q "%APPDATA%\Microsoft\Windows\Start Menu\Programs\GMNI PRSM" 2>nul
echo Done! You can now delete "$InstallDir" if desired.
pause
"@ | Set-Content -Path $UninstallBat -Encoding ASCII

# 3. Ensure Microsoft VC++ 2015-2022 x64 runtime (required by PyTorch CPU on 2015 Windows PCs) + Python 3.12
Write-Host "[3/7] Checking Visual C++ runtime & Python 3.10-3.12..." -ForegroundColor Cyan
if (-not (Test-Path "$env:WINDIR\System32\vcruntime140_1.dll")) {
  Write-Host "      Installing Microsoft VC++ Redistributable (required for Leda voice / PyTorch)..." -ForegroundColor Yellow
  if (Get-Command winget -ErrorAction SilentlyContinue) {
    Invoke-NativeSafe {
      & winget install -e --id Microsoft.VCRedist.2015+.x64 --silent --accept-package-agreements --accept-source-agreements
    }
  }
}

$PyExe = Find-Python3Exe
if (-not $PyExe) {
  Write-Host "      Python 3.10-3.12 not detected. Installing Python 3.12 automatically via winget..." -ForegroundColor Yellow
  if (Get-Command winget -ErrorAction SilentlyContinue) {
    Invoke-NativeSafe {
      & winget install -e --id Python.Python.3.12 --silent --accept-package-agreements --accept-source-agreements
    }
    Refresh-SessionPath
    Start-Sleep -Seconds 2
    $PyExe = Find-Python3Exe
  } else {
    Write-Host "      Opening python.org download page. Install Python 3.12 (check 'Add python.exe to PATH'), then re-run this installer." -ForegroundColor Yellow
    Start-Process "https://www.python.org/downloads/release/python-3128/"
  }
}

if ($PyExe) {
  Write-Host "      Using Python: $PyExe" -ForegroundColor Green
} else {
  Write-Host "      WARNING: Python 3.12 could not be resolved automatically." -ForegroundColor Yellow
}

# 4. Consolidate Kyutai/Pocket TTS cache inside $InstallDir\tts_cache & clear stale incomplete/lock files
Write-Host "[4/7] Preparing local Leda TTS cache ($HfHubDir)..." -ForegroundColor Cyan
New-Item -ItemType Directory -Path $HfHubDir -Force | Out-Null
$OrigHfHub = Join-Path $env:USERPROFILE ".cache\huggingface\hub"
if (Test-Path $OrigHfHub) {
  Get-ChildItem -Path $OrigHfHub -Directory -Filter "models--kyutai*" -ErrorAction SilentlyContinue | ForEach-Object {
    $dstModel = Join-Path $HfHubDir $_.Name
    if (-not (Test-Path $dstModel)) {
      Move-Item $_.FullName $dstModel -Force -ErrorAction SilentlyContinue
    }
  }
}
Get-ChildItem -Path $TtsCacheDir -Recurse -Include "*.incomplete", "*.lock" -ErrorAction SilentlyContinue | Remove-Item -Force -ErrorAction SilentlyContinue

$env:HF_HOME = $HfCacheDir
$env:HUGGINGFACE_HUB_CACHE = $HfHubDir
$env:HF_HUB_DISABLE_PROGRESS_BARS = "1"
$env:TQDM_DISABLE = "1"
$env:GMNI_BUNDLED_TTS_ROOT = Join-Path $InstallDir "backend\bundled_tts"
$env:GMNI_BUNDLED_TTS_DIR = Join-Path $InstallDir "backend\bundled_tts\leda"

# 5. Ensure backend\.venv, install CPU-only dependencies, and run live Leda voice check
Write-Host "[5/7] Verifying Python packages & running live offline Leda voice test..." -ForegroundColor Cyan
$VenvDir = Join-Path $InstallDir "backend\.venv"
$VenvPython = Join-Path $VenvDir "Scripts\python.exe"
if ($PyExe -and -not (Test-VenvHealthy $VenvPython)) {
  if (Test-Path $VenvDir) { Remove-Item $VenvDir -Recurse -Force -ErrorAction SilentlyContinue }
  Invoke-NativeSafe { & $PyExe -m venv $VenvDir }
}

if (Test-Path $VenvPython) {
  Invoke-NativeSafe { & $VenvPython -m pip install --upgrade pip --quiet }
  $ReqFile = Join-Path $InstallDir "backend\requirements.txt"
  if (Test-Path $ReqFile) {
    Invoke-NativeSafe {
      & $VenvPython -m pip install -r $ReqFile --extra-index-url https://download.pytorch.org/whl/cpu
    }
  }
  Invoke-NativeSafe {
    & $VenvPython -m pip install "numpy>=1.26.0" scipy pocket-tts "tokenizers<1.0" --extra-index-url https://download.pytorch.org/whl/cpu
  }

  $LedaCheck = @'
import os, sys
from pathlib import Path
sys.path.insert(0, str(Path(os.environ["GMNI_BUNDLED_TTS_ROOT"]).parent))
try:
    from app.ai_arsenal_engine import synthesize_cloud_voice, get_tts_status
    res = synthesize_cloud_voice({"text": "Hey Alex, Leda voice is ready!", "voice": "narrator_anime_girl"})
    print("LEDA_CHECK:", res.get("ok"), "PROVIDER:", res.get("provider_used"), "MS:", res.get("ms"), "ERR:", res.get("error"))
    print("TTS_STATUS:", get_tts_status())
    if not res.get("ok"):
        sys.exit(1)
except Exception:
    import traceback
    traceback.print_exc()
    sys.exit(1)
'@
  Invoke-NativeSafe {
    & $VenvPython -c $LedaCheck
  }
  if ($LASTEXITCODE -eq 0) {
    Write-Host "      [OK] Offline Leda voice passed live check!" -ForegroundColor Green
  } else {
    Write-Host "      WARNING: Leda voice check hit an issue. Check backend\logs\server.log or re-run when online." -ForegroundColor Yellow
  }
} else {
  Write-Host "      WARNING: Could not initialize backend\.venv." -ForegroundColor Yellow
}

# 6. Fresh installs only: auto-check/install missing free design/dev tools (updates skip this for speed)
if (-not $IsUpdate) {
  Write-Host "[6/7] Checking & installing missing free design/dev tools..." -ForegroundColor Cyan
  $FreeToolsScript = Join-Path $InstallDir "desktop\install-free-tools-windows.ps1"
  if (Test-Path $FreeToolsScript) {
    try {
      Invoke-NativeSafe { & $FreeToolsScript -NonInteractive }
    } catch {
      Write-Host "      Skipped free tools auto-install: $($_.Exception.Message)" -ForegroundColor Yellow
    }
  }
} else {
  Write-Host "[6/7] Update mode: skipping companion software installer (existing apps untouched)." -ForegroundColor DarkGray
}

# 7. Refresh Desktop & Start Menu shortcuts and launch GMNI PRSM
Write-Host "[7/7] Updating shortcuts & launching GMNI PRSM..." -ForegroundColor Cyan
$WshShell = New-Object -ComObject WScript.Shell
$IconPath = Join-Path $InstallDir "assets\icon.ico"
$VbsPath = Join-Path $InstallDir "launch_hidden.vbs"

$DesktopDir = [Environment]::GetFolderPath("Desktop")
$DesktopShortcut = $WshShell.CreateShortcut((Join-Path $DesktopDir "$AppDisplayName.lnk"))
$DesktopShortcut.TargetPath = "$env:WINDIR\System32\wscript.exe"
$DesktopShortcut.Arguments = "`"$VbsPath`""
$DesktopShortcut.WorkingDirectory = $InstallDir
if (Test-Path $IconPath) { $DesktopShortcut.IconLocation = "$IconPath,0" }
$DesktopShortcut.Description = "Launch GMNI PRSM Design/Developer Mastery Accelerator"
$DesktopShortcut.Save()

$StartMenuDir = Join-Path $env:APPDATA "Microsoft\Windows\Start Menu\Programs\GMNI PRSM"
New-Item -ItemType Directory -Path $StartMenuDir -Force | Out-Null

$StartShortcut = $WshShell.CreateShortcut((Join-Path $StartMenuDir "$AppDisplayName.lnk"))
$StartShortcut.TargetPath = "$env:WINDIR\System32\wscript.exe"
$StartShortcut.Arguments = "`"$VbsPath`""
$StartShortcut.WorkingDirectory = $InstallDir
if (Test-Path $IconPath) { $StartShortcut.IconLocation = "$IconPath,0" }
$StartShortcut.Description = "Launch GMNI PRSM Design/Developer Mastery Accelerator"
$StartShortcut.Save()

$UninstallShortcut = $WshShell.CreateShortcut((Join-Path $StartMenuDir "Uninstall GMNI PRSM.lnk"))
$UninstallShortcut.TargetPath = $UninstallBat
$UninstallShortcut.WorkingDirectory = $InstallDir
$UninstallShortcut.Save()

Write-Host ""
if ($IsUpdate) {
  Write-Host "UPDATE COMPLETE! Your progress and settings were preserved in $InstallDir" -ForegroundColor Green
} else {
  Write-Host "INSTALL COMPLETE! GMNI PRSM is installed in $InstallDir" -ForegroundColor Green
}
Write-Host "Launching GMNI PRSM now..." -ForegroundColor White
Start-Process -FilePath "$env:WINDIR\System32\wscript.exe" -ArgumentList "`"$VbsPath`"" -WorkingDirectory $InstallDir
Start-Sleep -Seconds 3
