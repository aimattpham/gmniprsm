param([switch]$NonInteractive)

$ErrorActionPreference = "Continue"

Write-Host ""
Write-Host "==========================================================" -ForegroundColor Magenta
Write-Host "  GMNI PRSM - Smart Automatic Free Software Installer" -ForegroundColor Magenta
Write-Host "==========================================================" -ForegroundColor Magenta
Write-Host ""
Write-Host "Checking which free apps are already installed (skipping existing ones, downloading missing ones)..." -ForegroundColor Cyan
Write-Host ""

$packages = @(
  @{ Name = "Visual Studio Code (Free Code Editor)"; Id = "Microsoft.VisualStudioCode"; Cmd = "code"; Paths = @("$env:LOCALAPPDATA\Programs\Microsoft VS Code\Code.exe") },
  @{ Name = "Node.js LTS (Free React / Next.js Engine)"; Id = "OpenJS.NodeJS.LTS"; Cmd = "node"; Paths = @("$env:ProgramFiles\nodejs\node.exe") },
  @{ Name = "Git (Free Version Control)"; Id = "Git.Git"; Cmd = "git"; Paths = @("$env:ProgramFiles\Git\cmd\git.exe") },
  @{ Name = "GitHub Desktop (Free 2-Click Code Uploads)"; Id = "GitHub.GitHubDesktop"; Cmd = ""; Paths = @("$env:LOCALAPPDATA\GitHubDesktop\GitHubDesktop.exe") },
  @{ Name = "Blender (Free 3D Modeling / GLB)"; Id = "BlenderFoundation.Blender"; Cmd = "blender"; Paths = @("$env:ProgramFiles\Blender Foundation", "D:\Program Files\Blender Foundation", "${env:ProgramFiles(x86)}\Steam\steamapps\common\Blender", "D:\SteamLibrary\steamapps\common\Blender", "D:\Steam\steamapps\common\Blender", "D:\Blender") },
  @{ Name = "Figma Desktop (Free UI & Ad Design)"; Id = "Figma.Figma"; Cmd = ""; Paths = @("$env:LOCALAPPDATA\Figma\Figma.exe") }
)

if (-not (Get-Command winget -ErrorAction SilentlyContinue)) {
  Write-Host "Windows App Installer (winget) was not found. Opening Microsoft Store to enable it..." -ForegroundColor Red
  Start-Process "ms-windows-store://pdp/?ProductId=9NBLGGH4NNS1"
  if (-not $NonInteractive) {
    Read-Host "Press Enter to close"
  }
  exit 1
}

$installedCount = 0
$skippedCount = 0

foreach ($pkg in $packages) {
  $alreadyThere = $false
  if ($pkg.Cmd -and (Get-Command $pkg.Cmd -ErrorAction SilentlyContinue)) {
    $alreadyThere = $true
  }
  if (-not $alreadyThere -and $pkg.Paths) {
    foreach ($p in $pkg.Paths) {
      if ($p -and (Test-Path $p)) {
        $alreadyThere = $true
        break
      }
    }
  }
  if (-not $alreadyThere) {
    $wingetCheck = winget list --id $pkg.Id -e 2>$null
    if ($wingetCheck -match [regex]::Escape($pkg.Id)) {
      $alreadyThere = $true
    }
  }

  if ($alreadyThere) {
    Write-Host "[OK] Already installed, skipping: $($pkg.Name)" -ForegroundColor DarkGray
    $skippedCount++
  } else {
    Write-Host "-> Downloading & installing missing app: $($pkg.Name)..." -ForegroundColor Green
    winget install --id $pkg.Id -e --accept-package-agreements --accept-source-agreements --silent
    $installedCount++
  }
}

Write-Host ""
Write-Host "Smart check complete: $installedCount newly installed, $skippedCount already installed and skipped." -ForegroundColor Green
Write-Host ""

$proto = "https:" + "//"
$hasDavinci = (Test-Path "$env:ProgramFiles\Blackmagic Design\DaVinci Resolve") -or (Test-Path "D:\Program Files\Blackmagic Design\DaVinci Resolve")
$hasCavalry = (Test-Path "$env:ProgramFiles\Cavalry") -or (Test-Path "$env:LOCALAPPDATA\Programs\Cavalry") -or (Test-Path "D:\Program Files\Cavalry") -or (Test-Path "D:\Cavalry")

if (-not $hasDavinci) {
  Write-Host "-> DaVinci Resolve Free not detected yet. Opening official free download page..." -ForegroundColor Yellow
  Start-Process ($proto + "www.blackmagicdesign.com/products/davinciresolve")
} else {
  Write-Host "[OK] DaVinci Resolve already installed, skipping download page." -ForegroundColor DarkGray
}

if (-not $hasCavalry) {
  Write-Host "-> Cavalry Free Starter not detected yet. Opening official free download page..." -ForegroundColor Yellow
  Start-Process ($proto + "cavalry.scenegroup.co/")
} else {
  Write-Host "[OK] Cavalry already installed, skipping download page." -ForegroundColor DarkGray
}

Write-Host ""
Write-Host "All set! Note: Figma Web, Rive, Lottie Creator, Meta Ad Library, Vercel, and GitHub also run LIVE right inside GMNI PRSM -> Tools & Motion Lab." -ForegroundColor Cyan
if (-not $NonInteractive) {
  Read-Host "Press Enter to close this installer window"
}
