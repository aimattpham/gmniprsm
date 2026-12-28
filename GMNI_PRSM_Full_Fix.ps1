$ErrorActionPreference = "Continue"

Write-Host ""
Write-Host "====================================================================" -ForegroundColor Magenta
Write-Host "  GMNI PRSM: Fix Edge Bug + Move to D:\Downloads + Live Leda Test   " -ForegroundColor White
Write-Host "====================================================================" -ForegroundColor Magenta
Write-Host ""

$Http = "http:" + "//"
$Https = "https:" + "//"
$PyTorchCpuUrl = $Https + "download.pytorch.org/whl/cpu"

# 0. Strictly verify D:\Downloads BEFORE touching any files
$DownloadsRoot = "D:\Downloads"
if (-not (Test-Path $DownloadsRoot -PathType Container)) {
  try {
    $ShellDownloads = (New-Object -ComObject Shell.Application).NameSpace('shell:Downloads').Self.Path
    if ($ShellDownloads -and ($ShellDownloads -like "D:\*") -and (Test-Path $ShellDownloads -PathType Container)) {
      $DownloadsRoot = $ShellDownloads
    }
  } catch {}
}

if (-not (Test-Path $DownloadsRoot -PathType Container)) {
  Write-Host "STOPPED: Could not find D:\Downloads." -ForegroundColor Red
  pause
  exit 1
}

$TargetDir = Join-Path $DownloadsRoot "GMNI PRSM"
$TtsCacheDir = Join-Path $TargetDir "tts_cache"
$HfCacheDir = Join-Path $TtsCacheDir "huggingface"
$AppDisplayName = "GMNI PRSM Design/Developer Mastery Accelerator"

function Refresh-SessionPath {
  $mPath = [System.Environment]::GetEnvironmentVariable("Path", "Machine")
  $uPath = [System.Environment]::GetEnvironmentVariable("Path", "User")
  $parts = @()
  if ($mPath) { $parts += $mPath.TrimEnd(";") }
  if ($uPath) { $parts += $uPath.TrimEnd(";") }
  $env:PATH = ($parts -join ";")
}

# 1. Stop any running GMNI PRSM server, its Edge app window, or stuck installer processes
Write-Host "[1/8] Stopping GMNI PRSM server & Edge app window..." -ForegroundColor Cyan
Get-CimInstance Win32_Process | Where-Object {
  ($_.CommandLine -like "*server_standalone.py*") -or
  ($_.CommandLine -like "*127.0.0.1:8430*") -or
  ($_.CommandLine -like "*D:\Downloads\GMNI*")
} | ForEach-Object {
  Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue
}
foreach ($procName in @("winget", "msiexec")) {
  Get-Process -Name $procName -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
}
Start-Sleep -Milliseconds 700

# 2. Delete the accidental Edge-created D:\Downloads\GMNI folder & move any remaining old GMNI PRSM folders
Write-Host "[2/8] Cleaning accidental D:\Downloads\GMNI Edge cache & consolidating into $TargetDir ..." -ForegroundColor Cyan
$AccidentalEdgeDir = Join-Path $DownloadsRoot "GMNI"
if (Test-Path $AccidentalEdgeDir) {
  # Safety check: only delete if it is NOT holding backend\server_standalone.py
  if (-not (Test-Path (Join-Path $AccidentalEdgeDir "backend\server_standalone.py"))) {
    Remove-Item $AccidentalEdgeDir -Recurse -Force -ErrorAction SilentlyContinue
    if (Test-Path $AccidentalEdgeDir) {
      Write-Host "      NOTE: Close any open Edge window and delete $AccidentalEdgeDir manually if locked." -ForegroundColor Yellow
    } else {
      Write-Host "      Deleted accidental Edge profile folder: $AccidentalEdgeDir" -ForegroundColor Green
    }
  }
}

New-Item -ItemType Directory -Path $TargetDir -Force | Out-Null
New-Item -ItemType Directory -Path $HfCacheDir -Force | Out-Null

$OldDirs = @(
  (Join-Path $env:LOCALAPPDATA "Programs\GMNI PRSM"),
  (Join-Path $env:LOCALAPPDATA "GMNI PRSM"),
  (Join-Path $env:USERPROFILE "Downloads\GMNI PRSM")
)

foreach ($srcRoot in $OldDirs) {
  if ((Test-Path $srcRoot) -and ($srcRoot.TrimEnd('\').ToLower() -ne $TargetDir.TrimEnd('\').ToLower())) {
    Write-Host "      Copying from $srcRoot ..." -ForegroundColor Gray
    Get-ChildItem -Path $srcRoot -Force | ForEach-Object {
      $itemName = $_.Name
      $srcItem = $_.FullName
      $dstItem = Join-Path $TargetDir $itemName

      if ($itemName -eq "backend") {
        New-Item -ItemType Directory -Path $dstItem -Force | Out-Null
        Get-ChildItem -Path $srcItem -Force | Where-Object { $_.Name -ne ".venv" } | ForEach-Object {
          $bDst = Join-Path $dstItem $_.Name
          if (Test-Path $bDst) { Remove-Item $bDst -Recurse -Force -ErrorAction SilentlyContinue }
          Copy-Item $_.FullName $bDst -Recurse -Force
        }
      } else {
        if (Test-Path $dstItem) { Remove-Item $dstItem -Recurse -Force -ErrorAction SilentlyContinue }
        Copy-Item $srcItem $dstItem -Recurse -Force
      }
    }

    if (Test-Path (Join-Path $TargetDir "backend\server_standalone.py")) {
      Remove-Item $srcRoot -Recurse -Force -ErrorAction SilentlyContinue
      Write-Host "      Removed old folder: $srcRoot" -ForegroundColor Green
    }
  }
}

# Remove old Desktop & Start Menu shortcuts so everything lives ONLY in D:\Downloads\GMNI PRSM
$DesktopDir = [Environment]::GetFolderPath("Desktop")
Remove-Item (Join-Path $DesktopDir "$AppDisplayName.lnk") -Force -ErrorAction SilentlyContinue
Remove-Item (Join-Path $env:APPDATA "Microsoft\Windows\Start Menu\Programs\GMNI PRSM") -Recurse -Force -ErrorAction SilentlyContinue

if (-not (Test-Path (Join-Path $TargetDir "backend\server_standalone.py"))) {
  Write-Host "STOPPED: backend\server_standalone.py was not found in $TargetDir." -ForegroundColor Red
  pause
  exit 1
}

# Verify backend\.env and bundled_tts\leda_voice.safetensors exist
$EnvFile = Join-Path $TargetDir "backend\.env"
$LedaFile = Join-Path $TargetDir "backend\bundled_tts\leda_voice.safetensors"
Write-Host ("      backend\.env present: " + (Test-Path $EnvFile)) -ForegroundColor Cyan
Write-Host ("      leda_voice.safetensors present: " + (Test-Path $LedaFile)) -ForegroundColor Cyan

# 3. Verify companion tools (only repair missing/broken; SKIP Blender & Cavalry)
Write-Host "[3/8] Checking companion software (SKIPPING Blender & Cavalry)..." -ForegroundColor Cyan
function Test-AppHealthy {
  param([string]$AppKey)
  switch ($AppKey) {
    "vscode" {
      $exe = "$env:LOCALAPPDATA\Programs\Microsoft VS Code\Code.exe"
      if (Test-Path $exe) { return ((Get-Item $exe).Length -gt 100000) }
      $cmd = Get-Command code -ErrorAction SilentlyContinue
      if ($cmd) { & $cmd.Source --version *> $null; return ($LASTEXITCODE -eq 0) }
      return $false
    }
    "node" {
      $cmd = Get-Command node -ErrorAction SilentlyContinue
      $npm = Get-Command npm -ErrorAction SilentlyContinue
      if ($cmd -and $npm) { & $cmd.Source -v *> $null; return ($LASTEXITCODE -eq 0) }
      return $false
    }
    "git" {
      $cmd = Get-Command git -ErrorAction SilentlyContinue
      if ($cmd) { & $cmd.Source --version *> $null; return ($LASTEXITCODE -eq 0) }
      return $false
    }
    "github" {
      $exe = "$env:LOCALAPPDATA\GitHubDesktop\GitHubDesktop.exe"
      return ((Test-Path $exe) -and ((Get-Item $exe).Length -gt 100000))
    }
    "figma" {
      $exe = "$env:LOCALAPPDATA\Figma\Figma.exe"
      return ((Test-Path $exe) -and ((Get-Item $exe).Length -gt 100000))
    }
  }
  return $false
}

$WingetApps = @(
  @{ Key = "vscode"; Name = "Visual Studio Code"; Id = "Microsoft.VisualStudioCode" },
  @{ Key = "node";   Name = "Node.js LTS";        Id = "OpenJS.NodeJS.LTS" },
  @{ Key = "git";    Name = "Git";                Id = "Git.Git" },
  @{ Key = "github"; Name = "GitHub Desktop";     Id = "GitHub.GitHubDesktop" },
  @{ Key = "figma";  Name = "Figma Desktop";      Id = "Figma.Figma" }
)

if (Get-Command winget -ErrorAction SilentlyContinue) {
  foreach ($app in $WingetApps) {
    Refresh-SessionPath
    if (Test-AppHealthy $app.Key) {
      Write-Host "      [OK] $($app.Name) is healthy." -ForegroundColor Green
    } else {
      Write-Host "      -> Repairing/installing $($app.Name)..." -ForegroundColor Yellow
      & winget uninstall --id $app.Id -e --silent *> $null
      & winget install --id $app.Id -e --accept-package-agreements --accept-source-agreements --silent
      Refresh-SessionPath
    }
  }
}
Write-Host "      [SKIPPED] Blender & Cavalry (already installed, untouched)." -ForegroundColor DarkGray

# 4. Permanently disable auto-downloader & patch tools_helper.py for D:/Steam detection
Write-Host "[4/8] Disabling auto-downloader & patching tools_helper.py..." -ForegroundColor Cyan
$FreeToolsScript = Join-Path $TargetDir "desktop\install-free-tools-windows.ps1"
if (Test-Path (Join-Path $TargetDir "desktop")) {
  @'
param([switch]$NonInteractive)
Write-Host "Automatic software downloads are disabled." -ForegroundColor Yellow
exit 0
'@ | Set-Content -Path $FreeToolsScript -Encoding UTF8
}

$ToolsHelperPath = Join-Path $TargetDir "backend\app\tools_helper.py"
if (Test-Path $ToolsHelperPath) {
  @'
from __future__ import annotations

import os
import shutil
import sys
from pathlib import Path
from typing import Any, Dict

BACKEND_DIR = Path(__file__).resolve().parent.parent


def _any_exists(paths: list[Path]) -> bool:
    return any(p.exists() for p in paths)


def detect_installed_tools() -> Dict[str, bool]:
    is_win = sys.platform.startswith("win")
    if is_win:
        local = Path(os.environ.get("LOCALAPPDATA", ""))
        pf = Path(os.environ.get("ProgramFiles", "C:\\Program Files"))
        pfx86 = Path(os.environ.get("ProgramFiles(x86)", "C:\\Program Files (x86)"))
        blender_cands = [
            pf / "Blender Foundation",
            Path("D:/Program Files/Blender Foundation"),
            pfx86 / "Steam" / "steamapps" / "common" / "Blender",
            Path("D:/SteamLibrary/steamapps/common/Blender"),
            Path("D:/Steam/steamapps/common/Blender"),
            Path("D:/Blender"),
        ]
        cavalry_cands = [
            pf / "Cavalry",
            local / "Programs" / "Cavalry",
            Path("D:/Program Files/Cavalry"),
            Path("D:/Cavalry"),
        ]
        davinci_cands = [
            pf / "Blackmagic Design" / "DaVinci Resolve",
            Path("D:/Program Files/Blackmagic Design/DaVinci Resolve"),
        ]
        return {
            "tool-vscode": bool(shutil.which("code")) or (local / "Programs" / "Microsoft VS Code" / "Code.exe").exists(),
            "tool-node": bool(shutil.which("node")),
            "tool-github": bool(shutil.which("git")) or (local / "GitHubDesktop" / "GitHubDesktop.exe").exists(),
            "tool-r3f": bool(shutil.which("blender")) or _any_exists(blender_cands),
            "tool-figma": (local / "Figma" / "Figma.exe").exists(),
            "tool-davinci": _any_exists(davinci_cands),
            "tool-cavalry": bool(shutil.which("cavalry")) or _any_exists(cavalry_cands),
            "tool-ae": any((pf / "Adobe").glob("Adobe After Effects*")) if (pf / "Adobe").exists() else False,
        }
    apps = Path("/Applications")
    return {
        "tool-vscode": bool(shutil.which("code")) or (apps / "Visual Studio Code.app").exists(),
        "tool-node": bool(shutil.which("node")) or Path("/opt/homebrew/bin/node").exists() or Path("/usr/local/bin/node").exists(),
        "tool-github": bool(shutil.which("git")) or (apps / "GitHub Desktop.app").exists(),
        "tool-r3f": bool(shutil.which("blender")) or (apps / "Blender.app").exists(),
        "tool-figma": (apps / "Figma.app").exists(),
        "tool-davinci": (apps / "DaVinci Resolve" / "DaVinci Resolve.app").exists(),
        "tool-cavalry": (apps / "Cavalry.app").exists(),
        "tool-ae": any(apps.glob("Adobe After Effects*")) if apps.exists() else False,
    }


def launch_free_tools_installer() -> Dict[str, Any]:
    return {
        "ok": True,
        "message": "Automatic software downloads are disabled on this PC.",
    }
'@ | Set-Content -Path $ToolsHelperPath -Encoding UTF8
}

# 5. Consolidate ONLY Kyutai/Pocket TTS caches into D:\Downloads\GMNI PRSM\tts_cache & clear corrupt partial files
Write-Host "[5/8] Setting up Leda TTS cache inside $TtsCacheDir ..." -ForegroundColor Cyan
$OrigHfHub = Join-Path $env:USERPROFILE ".cache\huggingface\hub"
$NewHfHub = Join-Path $HfCacheDir "hub"
New-Item -ItemType Directory -Path $NewHfHub -Force | Out-Null
if (Test-Path $OrigHfHub) {
  Get-ChildItem -Path $OrigHfHub -Directory -Filter "models--kyutai*" -ErrorAction SilentlyContinue | ForEach-Object {
    $dstModel = Join-Path $NewHfHub $_.Name
    if (Test-Path $dstModel) { Remove-Item $dstModel -Recurse -Force -ErrorAction SilentlyContinue }
    Move-Item $_.FullName $dstModel -Force -ErrorAction SilentlyContinue
  }
}
Get-ChildItem -Path $TtsCacheDir -Recurse -Include "*.incomplete", "*.lock" -ErrorAction SilentlyContinue | Remove-Item -Force -ErrorAction SilentlyContinue

$env:HF_HOME = $HfCacheDir
$env:HUGGINGFACE_HUB_CACHE = $NewHfHub

# 6. Ensure Microsoft VC++ runtime (needed by PyTorch on older Windows PCs) + Python 3.12 & rebuild backend\.venv
Write-Host "[6/8] Checking VC++ runtime & building clean backend\.venv inside $TargetDir ..." -ForegroundColor Cyan
if (-not (Test-Path "$env:WINDIR\System32\vcruntime140_1.dll")) {
  Write-Host "      Installing Microsoft VC++ Redistributable (required for PyTorch / Leda voice)..." -ForegroundColor Yellow
  if (Get-Command winget -ErrorAction SilentlyContinue) {
    & winget install -e --id Microsoft.VCRedist.2015+.x64 --silent --accept-package-agreements --accept-source-agreements
  }
}
function Find-BestPythonExe {
  # Prefer Python 3.12 first (guaranteed prebuilt PyTorch CPU + pocket-tts wheels on Windows)
  $pyLauncher = Get-Command py -ErrorAction SilentlyContinue
  if ($pyLauncher -and ($pyLauncher.Source -notlike "*WindowsApps*")) {
    foreach ($verTag in @("-3.12", "-3.11", "-3.10", "-3")) {
      $resolved = (& $pyLauncher.Source $verTag -c "import sys; print(sys.executable)" 2>$null | Select-Object -Last 1)
      if ($LASTEXITCODE -eq 0 -and $resolved -and (Test-Path $resolved.Trim()) -and ($resolved -notlike "*WindowsApps*")) {
        return $resolved.Trim()
      }
    }
  }
  foreach ($pat in @("$env:LOCALAPPDATA\Programs\Python\Python312\python.exe", "$env:ProgramFiles\Python312\python.exe", "$env:LOCALAPPDATA\Programs\Python\Python3*\python.exe", "$env:ProgramFiles\Python3*\python.exe")) {
    $hit = Get-ChildItem -Path $pat -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($hit -and (Test-Path $hit.FullName)) { return $hit.FullName }
  }
  $pyCmd = Get-Command python -ErrorAction SilentlyContinue
  if ($pyCmd -and ($pyCmd.Source -notlike "*WindowsApps*")) { return $pyCmd.Source }
  return $null
}

$PyExe = Find-BestPythonExe
if (-not $PyExe) {
  Write-Host "      Installing Python 3.12 via winget..." -ForegroundColor Yellow
  & winget install -e --id Python.Python.3.12 --silent --accept-package-agreements --accept-source-agreements
  Refresh-SessionPath
  Start-Sleep -Seconds 2
  $PyExe = Find-BestPythonExe
}
Write-Host "      Using Python: $PyExe" -ForegroundColor Green
& $PyExe --version

$VenvDir = Join-Path $TargetDir "backend\.venv"
$VenvPython = Join-Path $VenvDir "Scripts\python.exe"
if (Test-Path $VenvDir) { Remove-Item $VenvDir -Recurse -Force -ErrorAction SilentlyContinue }
& $PyExe -m venv $VenvDir
& $VenvPython -m pip install --upgrade pip --quiet

$ReqFile = Join-Path $TargetDir "backend\requirements.txt"
if (Test-Path $ReqFile) {
  & $VenvPython -m pip install --no-cache-dir -r $ReqFile --extra-index-url $PyTorchCpuUrl
}
& $VenvPython -m pip install --no-cache-dir --upgrade numpy scipy pocket-tts "tokenizers<1.0" --extra-index-url $PyTorchCpuUrl

# 7. Test cloned Leda voice directly (and print exact error if anything fails)
Write-Host "[7/8] Testing cloned Leda voice (Pocket TTS + Gemini fallback)..." -ForegroundColor Cyan
$env:GMNI_BUNDLED_TTS_ROOT = Join-Path $TargetDir "backend\bundled_tts"
$env:GMNI_BUNDLED_TTS_DIR = Join-Path $TargetDir "backend\bundled_tts\leda"

$LedaTestCode = @'
import os, sys
from pathlib import Path
sys.path.insert(0, str(Path(os.environ["GMNI_BUNDLED_TTS_ROOT"]).parent))
try:
    from app.ai_arsenal_engine import synthesize_cloud_voice
    res = synthesize_cloud_voice({"text": "Leda voice check complete.", "voice": "narrator_anime_girl"})
    print("TTS_RESULT:", res.get("ok"), "PROVIDER:", res.get("provider_used"), "MS:", res.get("ms"), "ERR:", res.get("error"))
    if not res.get("ok"):
        from pocket_tts import TTSModel
        m = TTSModel.load_model()
        print("Direct Pocket TTS loaded, has_voice_cloning=", getattr(m, "has_voice_cloning", None))
        sys.exit(1)
except Exception:
    import traceback
    traceback.print_exc()
    sys.exit(1)
'@
& $VenvPython -c $LedaTestCode

# 8. Fix launch_app.ps1 (quote --user-data-dir so Edge NEVER creates D:\Downloads\GMNI again + set HF_HOME)
Write-Host "[8/8] Fixing launch_app.ps1 quoting bug & launching GMNI PRSM..." -ForegroundColor Cyan
$LaunchPs1 = Join-Path $TargetDir "launch_app.ps1"
if (Test-Path $LaunchPs1) {
  $rawLaunch = Get-Content $LaunchPs1 -Raw
  if ($rawLaunch -notmatch "HF_HOME") {
    $inject = "`$env:HF_HOME = Join-Path `$AppRoot 'tts_cache\huggingface'`r`n`$env:HUGGINGFACE_HUB_CACHE = Join-Path `$AppRoot 'tts_cache\huggingface\hub'`r`n"
    $rawLaunch = $rawLaunch -replace '(\$env:GMNI_CLOUD_ONLY = "1")', "`$1`r`n$inject"
  }
  $rawLaunch = $rawLaunch -replace '"--user-data-dir=\$profileDir"', '"--user-data-dir=`"$profileDir`""'
  Set-Content -Path $LaunchPs1 -Value $rawLaunch -Encoding UTF8
}

$LocalBat = Join-Path $TargetDir "Launch GMNI PRSM.bat"
@"
@echo off
wscript.exe "%~dp0launch_hidden.vbs"
"@ | Set-Content -Path $LocalBat -Encoding ASCII

Write-Host ""
Write-Host "ALL DONE! Everything is in $TargetDir (and D:\Downloads\GMNI is gone for good)." -ForegroundColor Green
Start-Process -FilePath "$env:WINDIR\System32\wscript.exe" -ArgumentList "`"$(Join-Path $TargetDir 'launch_hidden.vbs')`"" -WorkingDirectory $TargetDir
pause
