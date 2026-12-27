$ErrorActionPreference = "SilentlyContinue"

$AppRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $AppRoot

$env:GMNI_CLOUD_ONLY = "1"
# Installed Windows voices avoid model downloads and CPU-heavy warmup.
$env:GMNI_DISABLE_LOCAL_POCKET_TTS = "1"
$env:HF_HOME = Join-Path $AppRoot "tts_cache\huggingface"
$env:HUGGINGFACE_HUB_CACHE = Join-Path $AppRoot "tts_cache\huggingface\hub"
$env:HF_HUB_DISABLE_PROGRESS_BARS = "1"
$env:TQDM_DISABLE = "1"
$env:GMNI_BUNDLED_TTS_ROOT = Join-Path $AppRoot "backend\bundled_tts"
$env:GMNI_BUNDLED_TTS_DIR = Join-Path $AppRoot "backend\bundled_tts\leda"

$HealthUrl = "http://127.0.0.1:8430/api/health"
$AppUrl = "http://127.0.0.1:8430"

function Test-ServerReady {
  try {
    $resp = Invoke-WebRequest -UseBasicParsing -TimeoutSec 2 $HealthUrl
    return ($resp.StatusCode -eq 200)
  } catch {
    return $false
  }
}

if (-not (Test-ServerReady)) {
  $pyExe = $null
  $pyArgs = @("backend\server_standalone.py")

  # 1. Prefer isolated backend virtual environment (windowless pythonw.exe, then python.exe)
  $venvPythonw = Join-Path $AppRoot "backend\.venv\Scripts\pythonw.exe"
  $venvPython = Join-Path $AppRoot "backend\.venv\Scripts\python.exe"
  if (Test-Path $venvPythonw) {
    $pyExe = $venvPythonw
  } elseif (Test-Path $venvPython) {
    $pyExe = $venvPython
  } else {
    # 2. Fallback to system Python launcher / pythonw / python (never WindowsApps stubs)
    $pywCmd = Get-Command pyw -ErrorAction SilentlyContinue
    if ($pywCmd -and ($pywCmd.Source -notlike "*WindowsApps*")) {
      $pyExe = $pywCmd.Source
      $pyArgs = @("-3", "backend\server_standalone.py")
    } else {
      $pythonwCmd = Get-Command pythonw -ErrorAction SilentlyContinue
      if ($pythonwCmd -and ($pythonwCmd.Source -notlike "*WindowsApps*")) {
        $pyExe = $pythonwCmd.Source
      } else {
        $pyCmd = Get-Command py -ErrorAction SilentlyContinue
        if ($pyCmd -and ($pyCmd.Source -notlike "*WindowsApps*")) {
          $pyExe = $pyCmd.Source
          $pyArgs = @("-3", "backend\server_standalone.py")
        } else {
          $pythonCmd = Get-Command python -ErrorAction SilentlyContinue
          if ($pythonCmd -and ($pythonCmd.Source -notlike "*WindowsApps*")) {
            $pyExe = $pythonCmd.Source
          } else {
            # 3. Direct lookup in per-user Python installs (prefer 3.12 -> 3.11 -> 3.10)
            foreach ($verDir in @("Python312", "Python311", "Python310")) {
              $candW = Join-Path "$env:LOCALAPPDATA\Programs\Python\$verDir" "pythonw.exe"
              $candP = Join-Path "$env:LOCALAPPDATA\Programs\Python\$verDir" "python.exe"
              if (Test-Path $candW) { $pyExe = $candW; break }
              if (Test-Path $candP) { $pyExe = $candP; break }
            }
            if (-not $pyExe) {
              $foundW = Get-ChildItem -Path "$env:LOCALAPPDATA\Programs\Python\Python3*\pythonw.exe" -ErrorAction SilentlyContinue | Sort-Object -Property FullName -Descending | Select-Object -First 1
              if ($foundW -and (Test-Path $foundW.FullName)) {
                $pyExe = $foundW.FullName
              } else {
                $foundP = Get-ChildItem -Path "$env:LOCALAPPDATA\Programs\Python\Python3*\python.exe" -ErrorAction SilentlyContinue | Sort-Object -Property FullName -Descending | Select-Object -First 1
                if ($foundP -and (Test-Path $foundP.FullName)) {
                  $pyExe = $foundP.FullName
                }
              }
            }
          }
        }
      }
    }
  }

  if (-not $pyExe) {
    Add-Type -AssemblyName PresentationFramework
    [System.Windows.MessageBox]::Show(
      "Python 3 was not found on this PC. Re-run 'Install or Update GMNI PRSM (1-Click).bat' to set up Python 3.12 automatically.",
      "GMNI PRSM - Python 3 Required",
      [System.Windows.MessageBoxButton]::OK,
      [System.Windows.MessageBoxImage]::Warning
    ) | Out-Null
    exit 1
  }

  Start-Process -FilePath $pyExe -ArgumentList $pyArgs -WorkingDirectory $AppRoot -WindowStyle Hidden

  # Allow up to 60 seconds for cold boot on older 2015 HDD/CPU systems
  $serverReady = $false
  $deadline = (Get-Date).AddSeconds(60)
  while ((Get-Date) -lt $deadline) {
    if (Test-ServerReady) {
      $serverReady = $true
      break
    }
    Start-Sleep -Milliseconds 400
  }

  if (-not $serverReady) {
    $logPath = Join-Path $AppRoot "backend\logs\server.log"
    Add-Type -AssemblyName PresentationFramework
    [System.Windows.MessageBox]::Show(
      "GMNI PRSM took longer than 60 seconds to start. Please check the log file at:`n$logPath`n`nOr re-run 'Install or Update GMNI PRSM (1-Click).bat'.",
      "GMNI PRSM - Startup Timeout",
      [System.Windows.MessageBoxButton]::OK,
      [System.Windows.MessageBoxImage]::Error
    ) | Out-Null
    exit 1
  }
}

# Launch in native standalone App Window Mode (no browser tabs, no address bar)
$browserCandidates = @(
  "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe",
  "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe",
  "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
  "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
  "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe",
  "$env:LOCALAPPDATA\BraveSoftware\Brave-Browser\Application\brave.exe"
)

$appBrowser = $null
foreach ($cand in $browserCandidates) {
  if ($cand -and (Test-Path $cand)) {
    $appBrowser = $cand
    break
  }
}

$profileDir = Join-Path $AppRoot "app_window_profile"
if ($appBrowser) {
  # Explicitly quote --user-data-dir so spaces in "GMNI PRSM" never split into a stray "GMNI" folder
  Start-Process -FilePath $appBrowser -ArgumentList @(
    "--app=$AppUrl",
    "`"--user-data-dir=$profileDir`"",
    "--window-size=1440,920",
    "--autoplay-policy=no-user-gesture-required",
    "--no-first-run",
    "--no-default-browser-check"
  )
} else {
  Start-Process $AppUrl
}
