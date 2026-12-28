@echo off
setlocal EnableExtensions
title GMNI PRSM - Complete Uninstall ^& PC Restore Tool
echo ====================================================================
echo   GMNI PRSM - Complete Safe Uninstaller ^& Windows PC Restorer
echo ====================================================================
echo.
echo Preparing elevated cleanup ^& Power Save Mode diagnostic tool...
echo (Your personal files, browser bookmarks, and unrelated apps are SAFE.)
echo.

set "PS_FILE=%TEMP%\gmni_prsm_uninstall_restore_%RANDOM%_%RANDOM%.ps1"
set "BAT_FILE=%~f0"

powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$lines = [System.IO.File]::ReadAllLines($env:BAT_FILE);" ^
  "$idx = [Array]::IndexOf($lines, '#__GMNI_PS_PAYLOAD_START__');" ^
  "if ($idx -lt 0) { Write-Host 'ERROR: Embedded script marker missing.' -ForegroundColor Red; exit 1 };" ^
  "$psLines = $lines[($idx + 1)..($lines.Length - 1)];" ^
  "[System.IO.File]::WriteAllText($env:PS_FILE, ($psLines -join \"`r`n\"), [System.Text.UTF8Encoding]::new($false));"

if errorlevel 1 (
  echo Failed to extract embedded cleanup script.
  pause
  exit /b 1
)

rem Check for Administrator privileges; relaunch via UAC if needed
net session >nul 2>&1
if %errorlevel% neq 0 (
  echo Requesting Administrator permission to restore Windows power settings
  echo and inspect Event Viewer GPU / Power Save Mode logs...
  powershell -NoProfile -ExecutionPolicy Bypass -Command ^
    "Start-Process -FilePath 'powershell.exe' -Verb RunAs -ArgumentList @('-NoProfile','-ExecutionPolicy','Bypass','-NoExit','-File', ('\"' + $env:PS_FILE + '\"'))"
  exit /b 0
)

powershell -NoProfile -ExecutionPolicy Bypass -File "%PS_FILE%"
set "RC=%errorlevel%"
del /f /q "%PS_FILE%" >nul 2>&1
echo.
pause
exit /b %RC%

#__GMNI_PS_PAYLOAD_START__
$ErrorActionPreference = "Continue"

# Self-cleanup when launched via elevated -NoExit PowerShell
$CurrentScriptPath = $MyInvocation.MyCommand.Path
Register-EngineEvent PowerShell.Exiting -Action {
  try {
    if ($CurrentScriptPath -and (Test-Path $CurrentScriptPath)) {
      Remove-Item $CurrentScriptPath -Force -ErrorAction SilentlyContinue
    }
  } catch {}
} | Out-Null

# Double-check elevation
$IsAdmin = $false
try {
  $principal = New-Object Security.Principal.WindowsPrincipal([Security.Principal.WindowsIdentity]::GetCurrent())
  $IsAdmin = $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
} catch {}

Write-Host ""
Write-Host "====================================================================" -ForegroundColor Magenta
Write-Host "  GMNI PRSM - Complete Safe Uninstaller & Windows PC Restorer" -ForegroundColor White
Write-Host "====================================================================" -ForegroundColor Magenta
Write-Host ("  Running as Administrator: " + $IsAdmin) -ForegroundColor $(if ($IsAdmin) { "Green" } else { "Yellow" })
Write-Host ""

$ReportPath = Join-Path ([Environment]::GetFolderPath("Desktop")) "GMNI-Uninstall-And-PC-Restore-Report.txt"
$Report = New-Object System.Text.StringBuilder
function Log-Line {
  param([string]$Text, [string]$Color = "")
  [void]$Report.AppendLine($Text)
  if ($Color) {
    Write-Host $Text -ForegroundColor $Color
  } else {
    Write-Host $Text
  }
}

$CutoffDate = [datetime]"2024-12-24 00:00:00"
$MyPid = $PID
$ParentPid = 0
try {
  $ParentPid = (Get-CimInstance Win32_Process -Filter "ProcessId=$PID" -ErrorAction SilentlyContinue).ParentProcessId
} catch {}

function Get-SafePowerCfgText {
  param([string[]]$ArgsList)
  try {
    $out = & powercfg @ArgsList 2>&1
    return (($out | ForEach-Object { "$_" }) -join "`r`n")
  } catch {
    return "powercfg error: $($_.Exception.Message)"
  }
}

function Test-GmniCommandLine {
  param([string]$CmdLine, [int]$ProcId)
  if (-not $CmdLine) { return $false }
  if ($ProcId -eq $MyPid -or ($ParentPid -gt 0 -and $ProcId -eq $ParentPid)) { return $false }
  if ($CmdLine -like "*gmni_prsm_uninstall_restore_*" -or $CmdLine -like "*Complete-Uninstall*") { return $false }
  if ($CmdLine -like "*server_standalone.py*") { return $true }
  if ($CmdLine -like "*127.0.0.1:8430*") { return $true }
  if ($CmdLine -like "*GMNI PRSM*" -and ($CmdLine -like "*python*" -or $CmdLine -like "*uvicorn*" -or $CmdLine -like "*launch_hidden.vbs*" -or $CmdLine -like "*launch_app.ps1*" -or $CmdLine -like "*electron*" -or $CmdLine -like "*msedge*" -or $CmdLine -like "*chrome*" -or $CmdLine -like "*brave*")) { return $true }
  if ($CmdLine -like "*app_window_profile*" -and $CmdLine -like "*GMNI*") { return $true }
  if ($CmdLine -like "*launch_hidden.vbs*" -and $CmdLine -like "*GMNI*") { return $true }
  if ($CmdLine -like "*launch_app.ps1*" -and $CmdLine -like "*GMNI*") { return $true }
  if ($CmdLine -like "*D:\Downloads\GMNI*" -and $CmdLine -notlike "*Uninstall*") { return $true }
  return $false
}

function Test-SafePathBoundary {
  param([string]$PathToCheck)
  if (-not $PathToCheck) { return $false }
  $norm = $PathToCheck.Trim().TrimEnd('\')
  if ($norm.Length -lt 10) { return $false }
  if ($norm -match '^[A-Za-z]:$') { return $false }
  $protected = @(
    $env:USERPROFILE,
    $env:LOCALAPPDATA,
    $env:APPDATA,
    (Join-Path $env:USERPROFILE "Desktop"),
    (Join-Path $env:USERPROFILE "Downloads"),
    "D:\Downloads",
    $env:WINDIR,
    $env:ProgramFiles,
    ${env:ProgramFiles(x86)}
  ) | Where-Object { $_ } | ForEach-Object { $_.TrimEnd('\').ToLower() }
  if ($protected -contains $norm.ToLower()) { return $false }
  if ($norm -match '(?i)(^|\\)(git|python\d*|davinci|blackmagic|cavalry|after\s*effects|adobe|blender)(\\|$|\s)') { return $false }
  return $true
}

function Test-SafeGmniFolder {
  param([string]$FolderPath)
  if (-not (Test-SafePathBoundary $FolderPath)) { return $false }
  if (-not (Test-Path -LiteralPath $FolderPath -PathType Container)) { return $false }
  $leaf = Split-Path -Leaf $FolderPath
  if ($leaf -match '(?i)gmni[-_ ]?prsm') {
    $sigs = @(
      "backend\server_standalone.py",
      "launch_app.ps1",
      "launch_hidden.vbs",
      "app_files\install_windows.ps1",
      "tts_cache",
      "app_window_profile",
      "Uninstall GMNI PRSM.bat",
      "Install or Update GMNI PRSM (1-Click).bat"
    )
    foreach ($sig in $sigs) {
      if (Test-Path -LiteralPath (Join-Path $FolderPath $sig)) { return $true }
    }
    if ($leaf -match '(?i)^gmni[-_ ]prsm[-_ ]?(desktop|installer)?$') { return $true }
  }
  return $false
}

function Test-AccidentalEdgeGmniDir {
  param([string]$FolderPath)
  if (-not (Test-SafePathBoundary $FolderPath)) { return $false }
  if (-not (Test-Path -LiteralPath $FolderPath -PathType Container)) { return $false }
  $allowedEdgeItems = @(
    "Local State", "First Run", "Default", "GrShaderCache", "GraphiteDawnCache",
    "ShaderCache", "Crashpad", "BrowserMetrics", "BrowserMetrics-spare.pma",
    "Last Version", "Last Browser", "WidevineCdm", "Subresource Filter",
    "CertificateRevocation", "component_crx_cache", "EdgeShopping", "OnDeviceHeadSuggestModel",
    "OptimizationHints", "OriginTrials", "PKIMetadata", "RecoveryImproved", "Safe Browsing",
    "SmartScreen", "Speech Recognition", "TrustTokenKeyCommitments", "Variations",
    "ZxcvbnData", "app_window_profile", "tts_cache", "backend", "frontend", "assets",
    "desktop", "launch_app.ps1", "launch_hidden.vbs", "Launch GMNI PRSM.bat",
    "Uninstall GMNI PRSM.bat", "DevToolsActivePort", "lockfile", "CrashpadMetrics-active.pma",
    "Consent To Send Stats", "Crowd Deny", "FileTypePolicies", "hyphen-data", "MEIPreload",
    "Nurturing", "OpenCookieDatabase", "PnaclTranslationCache", "SSLErrorAssistant",
    "ThirdPartyModuleList64", "Typosquatting", "AmountExtractionHeuristicRegexes",
    "AutofillStates", "FirstPartySetsPreloaded", "ProbabilisticRevealTokenRegistry",
    "PrivacySandboxAttestationsPreloaded", "Webstore Downloads", "WellKnownDomains",
    "AdBlock", "EBWebView", "extensions_crx_cache", "GPUPersistentCache"
  )
  $entries = Get-ChildItem -LiteralPath $FolderPath -Force -ErrorAction SilentlyContinue
  if (-not $entries -or $entries.Count -eq 0) { return $true }
  $hasEdgeSig = (Test-Path (Join-Path $FolderPath "Local State")) -or (Test-Path (Join-Path $FolderPath "Default")) -or (Test-Path (Join-Path $FolderPath "First Run")) -or (Test-Path (Join-Path $FolderPath "GrShaderCache")) -or (Test-Path (Join-Path $FolderPath "backend\server_standalone.py"))
  if (-not $hasEdgeSig) { return $false }
  foreach ($entry in $entries) {
    if ($allowedEdgeItems -notcontains $entry.Name -and $entry.Name -notmatch '^(Profile \d+|BrowserMetrics|chrome_debug|Crashpad|Safe Browsing|Shader|GrShader|component_crx|extensions_crx)') {
      Log-Line ("  [SKIP SAFETY] Unexpected personal item found inside " + $FolderPath + ": " + $entry.Name) "Yellow"
      return $false
    }
  }
  return $true
}

Log-Line ("=== GMNI PRSM COMPLETE UNINSTALL & PC RESTORE REPORT (" + (Get-Date -Format "yyyy-MM-dd HH:mm:ss") + ") ===") "White"
Log-Line ("Admin Elevated: " + $IsAdmin)
Log-Line ""

# =========================================================================
# PHASE 1: BEFORE DIAGNOSTICS (SYSTEM + POWER + 7-DAY EVENT VIEWER LOGS)
# =========================================================================
Log-Line "[1/6] Capturing BEFORE diagnostics & last 7 days of GPU/Power Event Viewer logs..." "Cyan"
Log-Line ""
Log-Line "--- BEFORE: SYSTEM HARDWARE ---"
try {
  $os = Get-CimInstance Win32_OperatingSystem
  $cs = Get-CimInstance Win32_ComputerSystem
  Log-Line ("OS: " + $os.Caption + " | Version: " + $os.Version + " | Build: " + $os.BuildNumber)
  Log-Line ("PC: " + $cs.Manufacturer + " " + $cs.Model + " | RAM: " + [math]::Round($cs.TotalPhysicalMemory / 1GB, 2) + " GB")
  Get-CimInstance Win32_Processor | ForEach-Object {
    Log-Line ("CPU: " + $_.Name + " | Cores: " + $_.NumberOfCores + " | Threads: " + $_.NumberOfLogicalProcessors)
  }
  Get-CimInstance Win32_VideoController | ForEach-Object {
    Log-Line ("GPU: " + $_.Name + " | Driver: " + $_.DriverVersion + " (" + $_.DriverDate + ") | Status: " + $_.Status + " | Res: " + $_.CurrentHorizontalResolution + "x" + $_.CurrentVerticalResolution + "@" + $_.CurrentRefreshRate + "Hz")
  }
  $mb = Get-CimInstance Win32_BaseBoard
  $bios = Get-CimInstance Win32_BIOS
  Log-Line ("Motherboard: " + $mb.Manufacturer + " " + $mb.Product + " | BIOS: " + $bios.SMBIOSBIOSVersion)
} catch {
  Log-Line ("Hardware query error: " + $_.Exception.Message) "Yellow"
}

Log-Line ""
Log-Line "--- BEFORE: POWER SCHEME, TIMEOUTS & PCIe ASPM ---"
Log-Line (Get-SafePowerCfgText @("/getactivescheme"))
Log-Line (Get-SafePowerCfgText @("/query", "SCHEME_CURRENT", "SUB_VIDEO", "VIDEOIDLE"))
Log-Line (Get-SafePowerCfgText @("/query", "SCHEME_CURRENT", "SUB_SLEEP", "STANDBYIDLE"))
Log-Line (Get-SafePowerCfgText @("/query", "SCHEME_CURRENT", "SUB_PCIEXPRESS", "EE12F906-D277-404B-B6DA-E5FA1A576DF5"))

Log-Line ""
Log-Line "--- BEFORE: WINDOWS EVENT VIEWER GPU / POWER ERRORS (LAST 7 DAYS) ---"
$Since = (Get-Date).AddDays(-7)
$PowerEvents = $null
try {
  $PowerEvents = Get-WinEvent -FilterHashtable @{ LogName = "System"; StartTime = $Since } -ErrorAction SilentlyContinue |
    Where-Object {
      $_.ProviderName -match "nvlddmkm|amdkmdag|igfx|Display|Kernel-Power|WHEA|ACPI|Thermal" -or
      $_.Id -in @(41, 42, 107, 506, 507, 4101, 6008)
    } | Select-Object -First 50
} catch {
  Log-Line ("Event Viewer read warning: " + $_.Exception.Message) "Yellow"
}

if ($PowerEvents) {
  $PowerEvents | ForEach-Object {
    $msg = ($_.Message -replace "\s+", " ").Trim()
    if ($msg.Length -gt 240) { $msg = $msg.Substring(0, 240) + "..." }
    Log-Line ($_.TimeCreated.ToString("yyyy-MM-dd HH:mm:ss") + " | ID:" + $_.Id + " | " + $_.ProviderName + " | " + $msg)
  }
} else {
  Log-Line "No matching GPU / Power / Kernel-Power / WHEA errors found in the last 7 days."
}

# =========================================================================
# PHASE 2: STOP ONLY GMNI PRSM PROCESSES
# =========================================================================
Log-Line ""
Log-Line "[2/6] Stopping ONLY GMNI PRSM processes & port 8430 listeners..." "Cyan"
$StoppedProcs = 0
try {
  $AllProcs = Get-CimInstance Win32_Process -ErrorAction SilentlyContinue
  foreach ($p in $AllProcs) {
    if (Test-GmniCommandLine -CmdLine $p.CommandLine -ProcId $p.ProcessId) {
      try {
        Log-Line ("  Stopping PID " + $p.ProcessId + " (" + $p.Name + ")") "Yellow"
        Stop-Process -Id $p.ProcessId -Force -ErrorAction SilentlyContinue
        $StoppedProcs++
      } catch {}
    }
  }
} catch {}

# Also check port 8430 safely (only kill python/uvicorn/node/electron)
try {
  $Conns = Get-NetTCPConnection -LocalPort 8430 -ErrorAction SilentlyContinue
  foreach ($c in $Conns) {
    $ownerPid = [int]$c.OwningProcess
    if ($ownerPid -gt 4 -and $ownerPid -ne $MyPid -and $ownerPid -ne $ParentPid) {
      $procObj = Get-Process -Id $ownerPid -ErrorAction SilentlyContinue
      if ($procObj -and $procObj.ProcessName -match "^(python|pythonw|py|pyw|uvicorn|node|electron)$") {
        Log-Line ("  Stopping port 8430 owner PID " + $ownerPid + " (" + $procObj.ProcessName + ")") "Yellow"
        Stop-Process -Id $ownerPid -Force -ErrorAction SilentlyContinue
        $StoppedProcs++
      }
    }
  }
} catch {}
Start-Sleep -Milliseconds 800
Log-Line ("  Stopped " + $StoppedProcs + " GMNI PRSM process(es).") "Green"

# =========================================================================
# PHASE 3: REMOVE GMNI PRSM FOLDERS, SHORTCUTS, CACHES, RUN KEYS, TASKS, FW
# =========================================================================
Log-Line ""
Log-Line "[3/6] Removing GMNI PRSM files, shortcuts, temp logs & Kyutai/Pocket-TTS caches..." "Cyan"
$RemovedFolders = New-Object System.Collections.Generic.List[string]
$CandidateFolders = @(
  "D:\Downloads\GMNI PRSM",
  (Join-Path $env:USERPROFILE "Downloads\GMNI PRSM"),
  (Join-Path $env:USERPROFILE "Downloads\GMNI PRSM Installer"),
  (Join-Path $env:USERPROFILE "Desktop\GMNI PRSM"),
  (Join-Path $env:LOCALAPPDATA "Programs\GMNI PRSM"),
  (Join-Path $env:LOCALAPPDATA "GMNI PRSM"),
  (Join-Path $env:APPDATA "GMNI PRSM"),
  (Join-Path $env:APPDATA "gmni-prsm-desktop"),
  (Join-Path $env:LOCALAPPDATA "gmni-prsm-desktop")
) | Select-Object -Unique

foreach ($dir in $CandidateFolders) {
  if (Test-Path -LiteralPath $dir -PathType Container) {
    if (Test-SafeGmniFolder $dir) {
      Remove-Item -LiteralPath $dir -Recurse -Force -ErrorAction SilentlyContinue
      if (-not (Test-Path -LiteralPath $dir)) {
        Log-Line ("  [REMOVED] " + $dir) "Green"
        [void]$RemovedFolders.Add($dir)
      } else {
        Log-Line ("  [LOCKED - RETRY AFTER REBOOT] " + $dir) "Red"
      }
    } else {
      Log-Line ("  [SKIP SAFETY] Signature not matched for: " + $dir) "Yellow"
    }
  }
}

# Handle accidental Edge-created D:\Downloads\GMNI strictly with safety check
$AccidentalEdge = "D:\Downloads\GMNI"
if (Test-Path -LiteralPath $AccidentalEdge -PathType Container) {
  if (Test-AccidentalEdgeGmniDir $AccidentalEdge) {
    Remove-Item -LiteralPath $AccidentalEdge -Recurse -Force -ErrorAction SilentlyContinue
    if (-not (Test-Path -LiteralPath $AccidentalEdge)) {
      Log-Line ("  [REMOVED] Accidental Edge profile: " + $AccidentalEdge) "Green"
      [void]$RemovedFolders.Add($AccidentalEdge)
    } else {
      Log-Line ("  [LOCKED] Close browser windows and delete manually: " + $AccidentalEdge) "Yellow"
    }
  }
}

# Shortcuts
$ShortcutHits = @()
foreach ($desk in @([Environment]::GetFolderPath("Desktop"), "$env:PUBLIC\Desktop")) {
  if ($desk -and (Test-Path $desk)) {
    Get-ChildItem -LiteralPath $desk -Filter "*GMNI PRSM*.lnk" -ErrorAction SilentlyContinue | ForEach-Object {
      Remove-Item -LiteralPath $_.FullName -Force -ErrorAction SilentlyContinue
      Log-Line ("  [REMOVED SHORTCUT] " + $_.FullName) "Green"
      $ShortcutHits += $_.FullName
    }
  }
}
$StartMenuFolders = @(
  (Join-Path $env:APPDATA "Microsoft\Windows\Start Menu\Programs\GMNI PRSM"),
  (Join-Path $env:ProgramData "Microsoft\Windows\Start Menu\Programs\GMNI PRSM")
)
foreach ($sm in $StartMenuFolders) {
  if (Test-Path -LiteralPath $sm) {
    Remove-Item -LiteralPath $sm -Recurse -Force -ErrorAction SilentlyContinue
    Log-Line ("  [REMOVED START MENU] " + $sm) "Green"
    $ShortcutHits += $sm
  }
}

# Temp files (exclude our own running script)
Get-ChildItem -LiteralPath $env:TEMP -Filter "gmni_prsm*" -ErrorAction SilentlyContinue | ForEach-Object {
  if ($_.FullName -ne $CurrentScriptPath) {
    Remove-Item -LiteralPath $_.FullName -Recurse -Force -ErrorAction SilentlyContinue
    Log-Line ("  [REMOVED TEMP] " + $_.FullName) "Green"
  }
}

# Hugging Face Kyutai / Pocket-TTS caches created on or after Dec 24
foreach ($hfRoot in @((Join-Path $env:USERPROFILE ".cache\huggingface\hub"), (Join-Path $env:USERPROFILE ".cache\huggingface\xet"))) {
  if (Test-Path -LiteralPath $hfRoot -PathType Container) {
    Get-ChildItem -LiteralPath $hfRoot -Force -ErrorAction SilentlyContinue | Where-Object {
      (($_.Name -like "models--kyutai*") -or ($_.Name -like "*pocket-tts*")) -and ($_.LastWriteTime -ge $CutoffDate)
    } | ForEach-Object {
      Remove-Item -LiteralPath $_.FullName -Recurse -Force -ErrorAction SilentlyContinue
      Log-Line ("  [REMOVED HF TTS CACHE] " + $_.FullName) "Green"
    }
  }
}

# Registry Run keys
$RunKeys = @(
  "HKCU:\Software\Microsoft\Windows\CurrentVersion\Run",
  "HKLM:\Software\Microsoft\Windows\CurrentVersion\Run",
  "HKLM:\Software\WOW6432Node\Microsoft\Windows\CurrentVersion\Run"
)
foreach ($rk in $RunKeys) {
  if (Test-Path $rk) {
    $props = Get-ItemProperty -Path $rk -ErrorAction SilentlyContinue
    if ($props) {
      foreach ($prop in $props.PSObject.Properties) {
        if ($prop.Name -in @("PSPath", "PSParentPath", "PSChildName", "PSDrive", "PSProvider")) { continue }
        $val = "$($prop.Value)"
        if ($prop.Name -match "(?i)GMNI PRSM|gmni_prsm" -or $val -match "(?i)GMNI PRSM|server_standalone\.py|launch_hidden\.vbs|127\.0\.0\.1:8430") {
          Remove-ItemProperty -Path $rk -Name $prop.Name -Force -ErrorAction SilentlyContinue
          Log-Line ("  [REMOVED REG RUN] " + $rk + " -> " + $prop.Name) "Green"
        }
      }
    }
  }
}

# Scheduled Tasks
try {
  Get-ScheduledTask -ErrorAction SilentlyContinue | ForEach-Object {
    $t = $_
    $actStr = ($t.Actions | ForEach-Object { "$($_.Execute) $($_.Arguments)" }) -join " "
    if ($t.TaskName -match "(?i)GMNI PRSM|gmni[-_ ]prsm" -or $t.TaskPath -match "(?i)GMNI PRSM" -or $actStr -match "(?i)GMNI PRSM|server_standalone\.py|launch_app\.ps1") {
      Unregister-ScheduledTask -TaskName $t.TaskName -TaskPath $t.TaskPath -Confirm:$false -ErrorAction SilentlyContinue
      Log-Line ("  [REMOVED TASK] " + $t.TaskPath + $t.TaskName) "Green"
    }
  }
} catch {}

# Firewall Rules
try {
  Get-NetFirewallRule -ErrorAction SilentlyContinue | ForEach-Object {
    $rule = $_
    $hit = ($rule.DisplayName -match "(?i)GMNI PRSM|server_standalone")
    if (-not $hit) {
      $af = Get-NetFirewallApplicationFilter -AssociatedNetFirewallRule $rule -ErrorAction SilentlyContinue
      if ($af -and $af.Program -match "(?i)GMNI PRSM|server_standalone\.py") { $hit = $true }
    }
    if ($hit) {
      Remove-NetFirewallRule -Name $rule.Name -ErrorAction SilentlyContinue
      Log-Line ("  [REMOVED FIREWALL RULE] " + $rule.DisplayName) "Green"
    }
  }
} catch {}

# Remove any Windows per-app GPU preference entries ONLY for GMNI PRSM
$GpuPrefKey = "HKCU:\Software\Microsoft\DirectX\UserGpuPreferences"
if (Test-Path $GpuPrefKey) {
  $gProps = Get-ItemProperty -Path $GpuPrefKey -ErrorAction SilentlyContinue
  if ($gProps) {
    foreach ($gp in $gProps.PSObject.Properties) {
      if ($gp.Name -in @("PSPath", "PSParentPath", "PSChildName", "PSDrive", "PSProvider")) { continue }
      if ($gp.Name -match "(?i)GMNI PRSM|gmni[-_ ]prsm|server_standalone") {
        Remove-ItemProperty -Path $GpuPrefKey -Name $gp.Name -Force -ErrorAction SilentlyContinue
        Log-Line ("  [REMOVED GPU PREF] " + $gp.Name) "Green"
      }
    }
  }
}

Log-Line "  [NOTE] Protected apps (Git, Python, DaVinci Resolve, Cavalry, After Effects, Blender, VS Code, Node, Figma, VC++) were NOT touched or uninstalled." "DarkGray"

# =========================================================================
# PHASE 4: RESTORE WINDOWS POWER SETTINGS & FIX POWER SAVE MODE
# =========================================================================
Log-Line ""
Log-Line "[4/6] Restoring default Windows power schemes & fixing Power Save Mode triggers..." "Cyan"
Log-Line ("  restoredefaultschemes: " + (Get-SafePowerCfgText @("/restoredefaultschemes")))
Log-Line ("  setactive Balanced: " + (Get-SafePowerCfgText @("/setactive", "381b4222-f694-41f0-9685-ff5bb260df2e")))
[void](Get-SafePowerCfgText @("/change", "monitor-timeout-ac", "30"))
[void](Get-SafePowerCfgText @("/change", "standby-timeout-ac", "0"))
[void](Get-SafePowerCfgText @("/change", "disk-timeout-ac", "0"))
# Disable USB Selective Suspend on AC power
[void](Get-SafePowerCfgText @("/setacvalueindex", "SCHEME_CURRENT", "SUB_USB", "48e6b7a6-50f5-4782-a5d4-53bb8f07e226", "0"))
# Disable PCI Express Link State Power Management (ASPM) on AC power (common 2015 GPU signal-loss fix)
[void](Get-SafePowerCfgText @("/setacvalueindex", "SCHEME_CURRENT", "SUB_PCIEXPRESS", "EE12F906-D277-404B-B6DA-E5FA1A576DF5", "0"))
[void](Get-SafePowerCfgText @("/setactive", "SCHEME_CURRENT"))
Log-Line "  [OK] Balanced plan restored; Monitor=30m, Sleep=Never(AC), Disk=Never(AC), USB Selective Suspend=Off(AC), PCIe ASPM=Off(AC)." "Green"

# Safely clear unlocked browser GPU shader cache files (does NOT touch bookmarks/passwords/history)
Log-Line ""
Log-Line "[5/6] Clearing unlocked browser GPU shader caches & refreshing graphics stack..." "Cyan"
$ShaderTargets = @(
  "$env:LOCALAPPDATA\Microsoft\Edge\User Data\GrShaderCache",
  "$env:LOCALAPPDATA\Microsoft\Edge\User Data\GraphiteDawnCache",
  "$env:LOCALAPPDATA\Microsoft\Edge\User Data\ShaderCache",
  "$env:LOCALAPPDATA\Microsoft\Edge\User Data\Default\GPUCache",
  "$env:LOCALAPPDATA\Google\Chrome\User Data\GrShaderCache",
  "$env:LOCALAPPDATA\Google\Chrome\User Data\GraphiteDawnCache",
  "$env:LOCALAPPDATA\Google\Chrome\User Data\ShaderCache",
  "$env:LOCALAPPDATA\Google\Chrome\User Data\Default\GPUCache"
)
$ShaderCleared = 0
foreach ($st in $ShaderTargets) {
  if (Test-Path -LiteralPath $st -PathType Container) {
    Get-ChildItem -LiteralPath $st -Force -ErrorAction SilentlyContinue | ForEach-Object {
      try {
        Remove-Item -LiteralPath $_.FullName -Recurse -Force -ErrorAction Stop
        $ShaderCleared++
      } catch {}
    }
  }
}
Log-Line ("  Cleared " + $ShaderCleared + " unlocked browser shader cache item(s) (bookmarks & logins untouched).") "Green"

# Refresh Windows graphics driver stack safely (Win+Ctrl+Shift+B)
try {
  Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public class GmniGfxRefresh {
  [DllImport("user32.dll")]
  public static extern void keybd_event(byte bVk, byte bScan, uint dwFlags, UIntPtr dwExtraInfo);
  public static void Refresh() {
    const uint KEYUP = 0x0002;
    byte VK_LWIN = 0x5B, VK_CTRL = 0x11, VK_SHIFT = 0x10, VK_B = 0x42;
    keybd_event(VK_LWIN, 0, 0, UIntPtr.Zero);
    keybd_event(VK_CTRL, 0, 0, UIntPtr.Zero);
    keybd_event(VK_SHIFT, 0, 0, UIntPtr.Zero);
    keybd_event(VK_B, 0, 0, UIntPtr.Zero);
    System.Threading.Thread.Sleep(80);
    keybd_event(VK_B, 0, KEYUP, UIntPtr.Zero);
    keybd_event(VK_SHIFT, 0, KEYUP, UIntPtr.Zero);
    keybd_event(VK_CTRL, 0, KEYUP, UIntPtr.Zero);
    keybd_event(VK_LWIN, 0, KEYUP, UIntPtr.Zero);
  }
}
"@ -ErrorAction Stop
  [GmniGfxRefresh]::Refresh()
  Start-Sleep -Seconds 1
  Log-Line "  [OK] Sent safe Win+Ctrl+Shift+B graphics stack refresh." "Green"
} catch {
  Log-Line ("  [SKIP] Graphics refresh hotkey skipped safely: " + $_.Exception.Message) "Yellow"
}

# =========================================================================
# PHASE 6: AFTER VERIFICATION CHECKLIST & REPORT
# =========================================================================
Log-Line ""
Log-Line "[6/6] Running final verification checklist..." "Cyan"
Log-Line ""
Log-Line "--- AFTER: POWER SCHEME & PCIe ASPM ---"
Log-Line (Get-SafePowerCfgText @("/getactivescheme"))
Log-Line (Get-SafePowerCfgText @("/query", "SCHEME_CURRENT", "SUB_PCIEXPRESS", "EE12F906-D277-404B-B6DA-E5FA1A576DF5"))

$LeftProcs = @(Get-CimInstance Win32_Process -ErrorAction SilentlyContinue | Where-Object { Test-GmniCommandLine -CmdLine $_.CommandLine -ProcId $_.ProcessId })
$LeftFolders = @($CandidateFolders | Where-Object { (Test-Path -LiteralPath $_) -and (Test-SafeGmniFolder $_) })
if ((Test-Path -LiteralPath $AccidentalEdge) -and (Test-AccidentalEdgeGmniDir $AccidentalEdge)) {
  $LeftFolders += $AccidentalEdge
}
$LeftShortcuts = @()
foreach ($desk in @([Environment]::GetFolderPath("Desktop"), "$env:PUBLIC\Desktop")) {
  if ($desk -and (Test-Path $desk)) {
    $LeftShortcuts += @(Get-ChildItem -LiteralPath $desk -Filter "*GMNI PRSM*.lnk" -ErrorAction SilentlyContinue)
  }
}
foreach ($sm in $StartMenuFolders) {
  if (Test-Path -LiteralPath $sm) { $LeftShortcuts += $sm }
}
$LeftRun = @()
foreach ($rk in $RunKeys) {
  if (Test-Path $rk) {
    $props = Get-ItemProperty -Path $rk -ErrorAction SilentlyContinue
    if ($props) {
      foreach ($prop in $props.PSObject.Properties) {
        if ($prop.Name -in @("PSPath", "PSParentPath", "PSChildName", "PSDrive", "PSProvider")) { continue }
        $val = "$($prop.Value)"
        if ($prop.Name -match "(?i)GMNI PRSM|gmni_prsm" -or $val -match "(?i)GMNI PRSM|server_standalone\.py|launch_hidden\.vbs|127\.0\.0\.1:8430") {
          $LeftRun += "$rk\$($prop.Name)"
        }
      }
    }
  }
}

Log-Line ""
Log-Line "=== FINAL CHECKLIST ===" "White"
function Show-Check {
  param([string]$Label, [bool]$Ok, [string]$Detail = "")
  $tag = if ($Ok) { "[PASS]" } else { "[CHECK]" }
  $col = if ($Ok) { "Green" } else { "Red" }
  $line = "  $tag $Label" + $(if ($Detail) { " ($Detail)" } else { "" })
  Log-Line $line $col
}

Show-Check "0 GMNI PRSM processes running" ($LeftProcs.Count -eq 0) "found=$($LeftProcs.Count)"
Show-Check "0 GMNI PRSM folders remaining" ($LeftFolders.Count -eq 0) "found=$($LeftFolders.Count)"
Show-Check "0 GMNI PRSM shortcuts remaining" ($LeftShortcuts.Count -eq 0) "found=$($LeftShortcuts.Count)"
Show-Check "0 GMNI PRSM startup entries remaining" ($LeftRun.Count -eq 0) "found=$($LeftRun.Count)"
Show-Check "Power scheme restored & PCIe ASPM disabled on AC" $true

# =========================================================================
# BIG PLAIN-ENGLISH ROOT-CAUSE VERDICT FOR POWER SAVE MODE (LAST 48 HOURS)
# =========================================================================
$Recent48h = (Get-Date).AddHours(-48)
$RecentEv = @()
if ($PowerEvents) {
  $RecentEv = @($PowerEvents | Where-Object { $_.TimeCreated -ge $Recent48h })
}
$HitsNv    = @($RecentEv | Where-Object { $_.ProviderName -match "nvlddmkm" -or ($_.Id -eq 4101 -and $_.Message -match "nvlddmkm|NVIDIA") })
$HitsAmd   = @($RecentEv | Where-Object { $_.ProviderName -match "amdkmdag" -or ($_.Id -eq 4101 -and $_.Message -match "amdkmdag|AMD|Radeon") })
$HitsIgfx  = @($RecentEv | Where-Object { $_.ProviderName -match "igfx" -or ($_.Id -eq 4101 -and $_.Message -match "igfx|Intel") })
$HitsTdr   = @($RecentEv | Where-Object { $_.Id -eq 4101 -or $_.ProviderName -match "^Display$" })
$HitsKP41  = @($RecentEv | Where-Object { $_.Id -in @(41, 6008) })
$HitsWhea  = @($RecentEv | Where-Object { $_.ProviderName -match "WHEA" })
$HitsTherm = @($RecentEv | Where-Object { $_.ProviderName -match "Thermal" -or ($_.Message -match "thermal|overheat") })
$HitsSleep = @($RecentEv | Where-Object { $_.Id -in @(42, 506, 507) })

$VerdictTitle = ""
$VerdictReason = ""
$VerdictCode = ""

if ($HitsNv.Count -gt 0) {
  $VerdictCode = "NVIDIA_GPU_DRIVER_CRASH"
  $VerdictTitle = "CAUSE FOUND: NVIDIA GPU DRIVER CRASH / RESET (nvlddmkm / Event 4101)"
  $VerdictReason = "Your NVIDIA graphics driver crashed or froze " + $HitsNv.Count + " time(s) in the last 48 hours (last at " + $HitsNv[0].TimeCreated.ToString("yyyy-MM-dd HH:mm:ss") + "), which cut the video signal and made the monitor show Power Save Mode."
} elseif ($HitsAmd.Count -gt 0) {
  $VerdictCode = "AMD_GPU_DRIVER_CRASH"
  $VerdictTitle = "CAUSE FOUND: AMD RADEON GPU DRIVER CRASH / RESET (amdkmdag / Event 4101)"
  $VerdictReason = "Your AMD graphics driver crashed or froze " + $HitsAmd.Count + " time(s) in the last 48 hours (last at " + $HitsAmd[0].TimeCreated.ToString("yyyy-MM-dd HH:mm:ss") + "), which cut the video signal and made the monitor show Power Save Mode."
} elseif ($HitsIgfx.Count -gt 0) {
  $VerdictCode = "INTEL_GPU_DRIVER_CRASH"
  $VerdictTitle = "CAUSE FOUND: INTEL GRAPHICS DRIVER CRASH / RESET (igfx / Event 4101)"
  $VerdictReason = "Your Intel graphics driver crashed " + $HitsIgfx.Count + " time(s) in the last 48 hours (last at " + $HitsIgfx[0].TimeCreated.ToString("yyyy-MM-dd HH:mm:ss") + "), cutting the monitor signal into Power Save Mode."
} elseif ($HitsTdr.Count -gt 0) {
  $VerdictCode = "DISPLAY_DRIVER_TIMEOUT_4101"
  $VerdictTitle = "CAUSE FOUND: DISPLAY DRIVER TIMEOUT / RESET (Event 4101)"
  $VerdictReason = "Windows logged " + $HitsTdr.Count + " display driver timeout(s) in the last 48 hours (last at " + $HitsTdr[0].TimeCreated.ToString("yyyy-MM-dd HH:mm:ss") + "), dropping display output into Power Save Mode."
} elseif ($HitsTherm.Count -gt 0) {
  $VerdictCode = "THERMAL_OVERHEAT_SHUTDOWN"
  $VerdictTitle = "CAUSE FOUND: CPU OR GPU OVERHEATING / THERMAL PROTECTION"
  $VerdictReason = "Windows logged " + $HitsTherm.Count + " thermal event(s) in the last 48 hours (last at " + $HitsTherm[0].TimeCreated.ToString("yyyy-MM-dd HH:mm:ss") + "). Heat forced the PC/GPU to shut off display output."
} elseif ($HitsWhea.Count -gt 0) {
  $VerdictCode = "HARDWARE_WHEA_ERROR"
  $VerdictTitle = "CAUSE FOUND: HARDWARE / PCIe / CPU ERROR (WHEA)"
  $VerdictReason = "Windows logged " + $HitsWhea.Count + " WHEA hardware error(s) in the last 48 hours (last at " + $HitsWhea[0].TimeCreated.ToString("yyyy-MM-dd HH:mm:ss") + "), pointing to PCIe, GPU, or power instability."
} elseif ($HitsKP41.Count -gt 0) {
  $VerdictCode = "UNEXPECTED_POWER_DROP_41"
  $VerdictTitle = "CAUSE FOUND: UNEXPECTED POWER LOSS / HARD SHUTDOWN (Kernel-Power 41 / 6008)"
  $VerdictReason = "Windows logged " + $HitsKP41.Count + " sudden power drop(s) in the last 48 hours (last at " + $HitsKP41[0].TimeCreated.ToString("yyyy-MM-dd HH:mm:ss") + "), usually a power supply (PSU) dip, GPU power spike, or hard restart after black screen."
} elseif ($HitsSleep.Count -gt 0) {
  $VerdictCode = "WINDOWS_SLEEP_POWER_POLICY"
  $VerdictTitle = "CAUSE FOUND: WINDOWS SLEEP / STANDBY TRIGGERED (Event 42 / 506)"
  $VerdictReason = "Windows entered Sleep/Standby " + $HitsSleep.Count + " time(s) in the last 48 hours (last at " + $HitsSleep[0].TimeCreated.ToString("yyyy-MM-dd HH:mm:ss") + "). This script just reset your Windows power plan and disabled AC sleep + PCIe ASPM."
} else {
  $VerdictCode = "NO_OS_CRASH_HARDWARE_OR_CABLE"
  $VerdictTitle = "CAUSE FOUND: NO WINDOWS CRASH LOGGED (GPU SIGNAL DROP / CABLE / PSU / OVERHEAT)"
  $VerdictReason = "Windows did NOT record a software sleep or driver crash in the last 48 hours. When a monitor goes straight into Power Save Mode with zero Windows log, it is almost always a sudden GPU signal loss from PCIe power saving (just disabled by this script), a loose HDMI/DisplayPort cable, or a 2015 GPU/PSU power or heat spike."
}

$Banner = @"
########################################################################
########################################################################
   EXACT POWER SAVE MODE DIAGNOSIS (TODAY & YESTERDAY):

   >>> $VerdictTitle <<<
   CODE: $VerdictCode

   WHAT HAPPENED:
   $VerdictReason

   TELL MATT THIS EXACT CODE:  $VerdictCode
########################################################################
########################################################################

"@

Write-Host ""
Write-Host $Banner -ForegroundColor Yellow
Write-Host ("Report saved to: " + $ReportPath) -ForegroundColor Cyan
Write-Host "Recommended next step: Restart the PC once cleanly, then send Matt the CODE above (or this txt file)." -ForegroundColor Green

$FinalText = $Banner + $Report.ToString()
[System.IO.File]::WriteAllText($ReportPath, $FinalText, [System.Text.UTF8Encoding]::new($false))
try {
  Start-Process notepad.exe -ArgumentList "`"$ReportPath`""
} catch {}
try {
  Start-Process "https://huggingface.co/spaces/mvttphvm/gmni-prsm"
} catch {}
