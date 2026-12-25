# GMNI PRSM - build the Windows .exe (NSIS installer + portable).
# Run on Windows from PowerShell. If script execution is blocked, run once:
#   powershell -ExecutionPolicy Bypass -File .\desktop\build-windows-exe.ps1
# Requires: Node.js LTS (node + npm on PATH) and Python 3 (py launcher) for
# the packaged app's local backend at runtime.
$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot

foreach ($tool in @("node", "npm")) {
  if (-not (Get-Command $tool -ErrorAction SilentlyContinue)) {
    Write-Host "[GMNI PRSM] $tool was not found on PATH. Install Node.js LTS from https://nodejs.org/ and reopen PowerShell." -ForegroundColor Red
    exit 1
  }
}
Write-Host "[GMNI PRSM] node $(node --version), npm $(npm --version)"

function Invoke-Step([string]$Label, [string]$Dir, [string[]]$Command) {
  Write-Host "[GMNI PRSM] $Label"
  Push-Location $Dir
  try {
    & $Command[0] $Command[1..($Command.Count - 1)]
    if ($LASTEXITCODE -ne 0) { throw "$Label failed with exit code $LASTEXITCODE" }
  } finally {
    Pop-Location
  }
}

Invoke-Step "Building frontend production bundle..." "$Root\frontend" @("npm", "install")
Invoke-Step "Frontend build..." "$Root\frontend" @("npm", "run", "build")
Invoke-Step "Installing desktop dependencies..." "$Root\desktop" @("npm", "install")
Invoke-Step "Packaging standalone Windows .exe installer & portable app..." "$Root\desktop" @("npm", "run", "dist:win")

Write-Host "[GMNI PRSM] Done! Check $Root\dist-desktop for your Windows .exe files."
