$ErrorActionPreference = "Stop"

Write-Host ""
Write-Host "==========================================================" -ForegroundColor Magenta
Write-Host "   GMNI PRSM Design/Developer Mastery Accelerator (Windows Setup)    " -ForegroundColor White
Write-Host "==========================================================" -ForegroundColor Magenta
Write-Host ""

$InstallerDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$PayloadDir = Join-Path $InstallerDir "app_files"
if (-not (Test-Path $PayloadDir)) {
  $PayloadDir = $InstallerDir
}

$InstallDir = Join-Path $env:LOCALAPPDATA "Programs\GMNI PRSM"
$LegacyInstallDir = Join-Path $env:LOCALAPPDATA "GMNI PRSM"
$AppDisplayName = "GMNI PRSM Design/Developer Mastery Accelerator"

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
  # 1. Check Windows Python launcher (py -3)
  $pyLauncher = Get-Command py -ErrorAction SilentlyContinue
  if ($pyLauncher -and ($pyLauncher.Source -notlike "*WindowsApps*")) {
    try {
      $resolved = ""
      Invoke-NativeSafe {
        $script:resolved = (& $pyLauncher.Source -3 -c "import sys; print(sys.executable)" 2>$null | Select-Object -Last 1)
      }
      if ($LASTEXITCODE -eq 0 -and $resolved) {
        $resolved = $resolved.Trim()
        if ((Test-Path $resolved) -and ($resolved -notlike "*WindowsApps*")) {
          return $resolved
        }
      }
    } catch {}
  }

  # 2. Check python on PATH (skipping Microsoft Store stubs)
  $pyCmd = Get-Command python -ErrorAction SilentlyContinue
  if ($pyCmd -and ($pyCmd.Source -notlike "*WindowsApps*")) {
    try {
      $ver = ""
      Invoke-NativeSafe {
        $script:ver = (& $pyCmd.Source --version 2>$null | Select-Object -First 1)
      }
      if ($LASTEXITCODE -eq 0 -and ($ver -like "Python 3*")) {
        return $pyCmd.Source
      }
    } catch {}
  }

  # 3. Glob standard per-user and system Python 3 install locations (newest first)
  $globPatterns = @(
    "$env:LOCALAPPDATA\Programs\Python\Python3*\python.exe",
    "$env:ProgramFiles\Python3*\python.exe",
    "${env:ProgramFiles(x86)}\Python3*\python.exe"
  )
  $found = @()
  foreach ($pattern in $globPatterns) {
    $matches = Get-ChildItem -Path $pattern -ErrorAction SilentlyContinue
    if ($matches) { $found += $matches }
  }
  if ($found.Count -gt 0) {
    $best = $found | Sort-Object -Property FullName -Descending | Select-Object -First 1
    if ($best -and (Test-Path $best.FullName) -and ($best.FullName -notlike "*WindowsApps*")) {
      return $best.FullName
    }
  }

  return $null
}

# 1. Stop any running GMNI PRSM background server & preserve/migrate progress DB and .venv
Write-Host "[1/6] Preparing install folder ($InstallDir)..." -ForegroundColor Cyan
try {
  $procs = Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -like "*server_standalone.py*" }
  foreach ($p in $procs) {
    Stop-Process -Id $p.ProcessId -Force -ErrorAction SilentlyContinue
  }
  Start-Sleep -Milliseconds 400
} catch {
  # ignore if no server running
}

$SavedDataBackup = $null
$NewDb = Join-Path $InstallDir "backend\studio_progress.db"
$NewDataDir = Join-Path $InstallDir "backend\data"
$LegacyDb = Join-Path $LegacyInstallDir "backend\studio_progress.db"
$LegacyDataDir = Join-Path $LegacyInstallDir "backend\data"
$ExistingVenv = Join-Path $InstallDir "backend\.venv"

$SourceDb = if (Test-Path $NewDb) { $NewDb } elseif (Test-Path $LegacyDb) { $LegacyDb } else { $null }
$SourceDataDir = if (Test-Path $NewDataDir) { $NewDataDir } elseif (Test-Path $LegacyDataDir) { $LegacyDataDir } else { $null }
$BackupVenvPath = $null

if ($SourceDb -or $SourceDataDir -or (Test-Path $ExistingVenv)) {
  $SavedDataBackup = Join-Path $env:TEMP ("gmni_prsm_backup_" + [DateTimeOffset]::UtcNow.ToUnixTimeSeconds())
  New-Item -ItemType Directory -Path $SavedDataBackup -Force | Out-Null
  if ($SourceDb) {
    if ($SourceDb -eq $LegacyDb) {
      Write-Host "      Migrating existing progress database from legacy folder..." -ForegroundColor Green
    } else {
      Write-Host "      Found existing progress! Preserving your saved data..." -ForegroundColor Green
    }
    Copy-Item $SourceDb (Join-Path $SavedDataBackup "studio_progress.db") -Force
  }
  if ($SourceDataDir) {
    Copy-Item $SourceDataDir (Join-Path $SavedDataBackup "data") -Recurse -Force
  }
  if (Test-Path $ExistingVenv) {
    Write-Host "      Preserving existing Python virtual environment..." -ForegroundColor Green
    $BackupVenvPath = Join-Path $SavedDataBackup ".venv"
    try {
      Move-Item -Path $ExistingVenv -Destination $BackupVenvPath -Force
    } catch {
      $BackupVenvPath = $null
    }
  }
}

# 2. Copy fresh app files into %LOCALAPPDATA%\Programs\GMNI PRSM
Write-Host "[2/6] Installing app files into Windows Programs..." -ForegroundColor Cyan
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

# Restore preserved progress database, data, and .venv
if ($SavedDataBackup) {
  $bakDb = Join-Path $SavedDataBackup "studio_progress.db"
  $bakData = Join-Path $SavedDataBackup "data"
  if (Test-Path $bakDb) {
    Copy-Item $bakDb (Join-Path $InstallDir "backend\studio_progress.db") -Force
  }
  if (Test-Path $bakData) {
    Copy-Item $bakData (Join-Path $InstallDir "backend\data") -Recurse -Force
  }
  if ($BackupVenvPath -and (Test-Path $BackupVenvPath)) {
    $TargetVenv = Join-Path $InstallDir "backend\.venv"
    if (Test-Path $TargetVenv) {
      Remove-Item $TargetVenv -Recurse -Force -ErrorAction SilentlyContinue
    }
    Move-Item -Path $BackupVenvPath -Destination $TargetVenv -Force
  }
  Remove-Item $SavedDataBackup -Recurse -Force -ErrorAction SilentlyContinue
}

# Create clean Uninstall script inside InstallDir
$UninstallBat = Join-Path $InstallDir "Uninstall GMNI PRSM.bat"
@"
@echo off
echo Removing GMNI PRSM shortcuts and files...
powershell -NoProfile -Command "Get-CimInstance Win32_Process | Where-Object { `$_.CommandLine -like '*server_standalone.py*' } | ForEach-Object { Stop-Process -Id `$_.ProcessId -Force -ErrorAction SilentlyContinue }"
del /f /q "%USERPROFILE%\Desktop\$AppDisplayName.lnk" 2>nul
rmdir /s /q "%APPDATA%\Microsoft\Windows\Start Menu\Programs\GMNI PRSM" 2>nul
echo Done! You can now delete %LOCALAPPDATA%\Programs\GMNI PRSM if desired.
pause
"@ | Set-Content -Path $UninstallBat -Encoding ASCII

# 3. Ensure Python 3 runtime is installed + refresh PATH immediately
Write-Host "[3/6] Checking Python 3 runtime..." -ForegroundColor Cyan
$PyExe = Find-Python3Exe

if (-not $PyExe) {
  Write-Host "      Python 3 not detected. Installing Python 3.12 automatically via winget..." -ForegroundColor Yellow
  $winget = Get-Command winget -ErrorAction SilentlyContinue
  if ($winget) {
    Invoke-NativeSafe {
      & winget install -e --id Python.Python.3.12 --silent --accept-package-agreements --accept-source-agreements
    }
    Refresh-SessionPath
    Start-Sleep -Seconds 2
    $PyExe = Find-Python3Exe
  } else {
    Write-Host "      Opening python.org download page. Please install Python 3 (check 'Add python.exe to PATH')." -ForegroundColor Yellow
    Start-Process "https://www.python.org/downloads/"
  }
}

if ($PyExe) {
  Write-Host "      Using Python 3: $PyExe" -ForegroundColor Green
} else {
  Write-Host "      WARNING: Python 3 could not be resolved automatically. Finish installing Python 3, then re-run Setup." -ForegroundColor Yellow
}

# 4. Create isolated backend\.venv, install CPU-only Pocket TTS & requirements, and pre-warm Leda voice
Write-Host "[4/6] Setting up isolated Python environment & local Leda voice (~200MB, CPU-only)..." -ForegroundColor Cyan
if ($PyExe) {
  try {
    $VenvDir = Join-Path $InstallDir "backend\.venv"
    $VenvPython = Join-Path $VenvDir "Scripts\python.exe"
    if (-not (Test-Path $VenvPython)) {
      Write-Host "      Creating backend\.venv..." -ForegroundColor Cyan
      Invoke-NativeSafe { & $PyExe -m venv $VenvDir }
    }

    if (Test-Path $VenvPython) {
      Write-Host "      Upgrading pip..." -ForegroundColor Cyan
      Invoke-NativeSafe { & $VenvPython -m pip install --upgrade pip --quiet }

      $ReqFile = Join-Path $InstallDir "backend\requirements.txt"
      if (Test-Path $ReqFile) {
        Write-Host "      Installing backend requirements & CPU-only PyTorch / Pocket TTS..." -ForegroundColor Cyan
        Invoke-NativeSafe {
          & $VenvPython -m pip install -r $ReqFile --extra-index-url https://download.pytorch.org/whl/cpu
        }
        if ($LASTEXITCODE -ne 0) {
          Write-Host "      WARNING: Some packages failed to install (exit $LASTEXITCODE). Re-run Setup when online." -ForegroundColor Yellow
        }
      }

      # Pre-warm Pocket TTS weights + bundled Leda voice state BEFORE first launch
      Write-Host "      Pre-warming Pocket TTS Leda voice weights (zero API calls, zero login needed)..." -ForegroundColor Cyan
      $VoiceStatePath = Join-Path $InstallDir "backend\bundled_tts\leda_voice.safetensors"
      $env:GMNI_BUNDLED_TTS_ROOT = Join-Path $InstallDir "backend\bundled_tts"
      $env:GMNI_BUNDLED_TTS_DIR = Join-Path $InstallDir "backend\bundled_tts\leda"
      $WarmCode = "import os, sys; from pocket_tts import TTSModel; m = TTSModel.load_model(); p = sys.argv[1]; m.get_state_for_audio_prompt(p) if os.path.isfile(p) else None; print('Pocket TTS Leda voice pre-warmed.')"
      Invoke-NativeSafe {
        & $VenvPython -c $WarmCode "$VoiceStatePath"
      }
      if ($LASTEXITCODE -eq 0) {
        Write-Host "      Local Leda voice is pre-warmed and ready!" -ForegroundColor Green
      } else {
        Write-Host "      WARNING: Could not pre-warm Pocket TTS right now (offline or network blocked). Re-run Setup when online for instant first-hover voice." -ForegroundColor Yellow
      }
    } else {
      Write-Host "      WARNING: Virtual environment creation failed. Re-run Setup after checking Python 3." -ForegroundColor Yellow
    }
  } catch {
    Write-Host "      WARNING: Python environment / Pocket TTS setup hit an issue: $($_.Exception.Message)" -ForegroundColor Yellow
  }
} else {
  Write-Host "      Skipped Python venv & Pocket TTS setup until Python 3 is installed." -ForegroundColor Yellow
}

# 5. Auto-install missing free design/dev tools (non-interactive, skips existing apps)
Write-Host "[5/6] Checking & installing free companion design/dev tools..." -ForegroundColor Cyan
$FreeToolsScript = Join-Path $InstallDir "desktop\install-free-tools-windows.ps1"
if (Test-Path $FreeToolsScript) {
  try {
    Invoke-NativeSafe {
      & $FreeToolsScript -NonInteractive
    }
  } catch {
    Write-Host "      Skipped free tools auto-install: $($_.Exception.Message)" -ForegroundColor Yellow
  }
}

# 6. Create Desktop & Start Menu shortcuts pointing to %LOCALAPPDATA%\Programs\GMNI PRSM\launch_hidden.vbs
Write-Host "[6/6] Creating Desktop & Start Menu app shortcuts..." -ForegroundColor Cyan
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
Write-Host "Launching GMNI PRSM..." -ForegroundColor Green
Start-Process -FilePath "$env:WINDIR\System32\wscript.exe" -ArgumentList "`"$VbsPath`"" -WorkingDirectory $InstallDir

Write-Host ""
Write-Host "ALL DONE!" -ForegroundColor Green
Write-Host "Your app icon is now on your Desktop and Start Menu." -ForegroundColor White
Write-Host "You can safely delete this downloaded zip/installer folder." -ForegroundColor Gray
Write-Host ""
Start-Sleep -Seconds 3
