param([switch]$LibraryOnly)
$ErrorActionPreference = 'Stop'

function Get-FileDigest([string]$Path) {
    (Get-FileHash -LiteralPath $Path -Algorithm SHA256).Hash.ToLowerInvariant()
}
function Assert-NoReparse([string]$Path) {
    $current = [IO.Path]::GetFullPath($Path)
    while ($current) {
        if (Test-Path -LiteralPath $current) {
            $item = Get-Item -LiteralPath $current -Force
            if (($item.Attributes -band [IO.FileAttributes]::ReparsePoint) -ne 0) {
                throw "A junction or link is not allowed here: $current"
            }
        }
        $parent = [IO.Directory]::GetParent($current)
        if ($null -eq $parent) { break }
        $current = $parent.FullName
    }
}
function Test-AllowedPath([string]$Relative) {
    if ($Relative -match '[\\:]|(^|/)\.\.?(/|$)|^/|//') { return $false }
    return ($Relative -match '^frontend/dist/[A-Za-z0-9_./-]+\.(html|js|css|svg|png|jpg|jpeg|webp|ico|woff2?|json|mp4|webm)$' -or
        $Relative -match '^backend/app/[A-Za-z0-9_]+\.(py|ps1)$' -or
        $Relative -eq 'backend/server_standalone.py' -or
        $Relative -eq 'launch_app.ps1' -or $Relative -eq 'launch_hidden.vbs')
}
function Get-InstallCandidates {
    @('D:\Downloads\GMNI PRSM', (Join-Path $env:LOCALAPPDATA 'Programs\GMNI PRSM'),
      (Join-Path $env:LOCALAPPDATA 'GMNI PRSM')) | Where-Object {
        (Test-Path -LiteralPath (Join-Path $_ 'backend\server_standalone.py') -PathType Leaf) -and
        (Test-Path -LiteralPath (Join-Path $_ 'backend\.venv\Scripts\python.exe') -PathType Leaf) -and
        (Test-Path -LiteralPath (Join-Path $_ 'frontend\dist\index.html') -PathType Leaf)
    } | Select-Object -Unique
}
function Get-PortOwner {
    $connections = @(Get-NetTCPConnection -State Listen -LocalPort 8430 -ErrorAction SilentlyContinue)
    $owners = @($connections | Select-Object -ExpandProperty OwningProcess -Unique)
    if ($owners.Count -gt 1) { throw 'Port 8430 has multiple owners. Close GMNI PRSM and retry.' }
    if ($owners.Count -eq 1) {
        return Get-CimInstance Win32_Process -Filter ("ProcessId = " + $owners[0])
    }
    return $null
}
function Test-OwnedServer($Process, [string]$Root) {
    if (-not $Process -or -not $Process.ExecutablePath -or -not $Process.CommandLine) { return $false }
    if ([IO.Path]::GetFileName($Process.ExecutablePath) -notmatch '^python(w)?\.exe$') { return $false }
    $script = Join-Path $Root 'backend\server_standalone.py'
    $venv = Join-Path $Root 'backend\.venv\Scripts'
    $absolute = $Process.CommandLine -match ('(?i)(?:^|[ "])' + [regex]::Escape($script) + '"?\s*$')
    $venvExe = $Process.ExecutablePath.StartsWith($venv + '\', [StringComparison]::OrdinalIgnoreCase) -or
        $Process.CommandLine.StartsWith('"' + $venv + '\', [StringComparison]::OrdinalIgnoreCase)
    $relative = $Process.CommandLine -match '(?i)(^|[ "\\])backend[\\/]server_standalone\.py"?($|\s)'
    return ($absolute -or ($venvExe -and $relative))
}
function Stop-OwnedServer([string]$Root) {
    $owner = Get-PortOwner
    if (-not $owner) { return }
    if (-not (Test-OwnedServer $owner $Root)) {
        throw 'Port 8430 belongs to an unverified process. Close the running GMNI PRSM server, then retry.'
    }
    $again = Get-CimInstance Win32_Process -Filter ("ProcessId = " + $owner.ProcessId)
    if (-not $again -or $again.CreationDate -ne $owner.CreationDate -or -not (Test-OwnedServer $again $Root)) {
        throw 'The server process changed. Retry the update.'
    }
    Stop-Process -Id $again.ProcessId -ErrorAction Stop
    for ($i = 0; $i -lt 30; $i++) {
        if (-not (Get-PortOwner)) { return }
        Start-Sleep -Milliseconds 300
    }
    throw 'The existing server is still listening on port 8430.'
}
function Stop-StartedServer($Started, [datetime]$StartedAt, [string]$Root) {
    if (-not $Started) { return }
    $all = @(Get-CimInstance Win32_Process)
    $ids = @($Started.Id)
    for ($i = 0; $i -lt $all.Count; $i++) {
        $newIds = @($all | Where-Object { $ids -contains $_.ParentProcessId -and $ids -notcontains $_.ProcessId } | Select-Object -ExpandProperty ProcessId)
        if (-not $newIds.Count) { break }
        $ids += $newIds
    }
    foreach ($proc in @($all | Where-Object { $ids -contains $_.ProcessId -and $_.ProcessId -ne $Started.Id })) {
        if ($proc.CreationDate.ToUniversalTime() -ge $StartedAt.AddSeconds(-2) -and (Test-OwnedServer $proc $Root)) {
            Stop-Process -Id $proc.ProcessId -ErrorAction SilentlyContinue
        }
    }
    if (-not $Started.HasExited) { Stop-Process -Id $Started.Id -ErrorAction SilentlyContinue }
}
function Set-VerifiedFile([string]$Source, [string]$Destination) {
    $temporary = $Destination + '.gmni-' + [guid]::NewGuid().ToString('N') + '.tmp'
    try {
        [IO.File]::Copy($Source, $temporary, $false)
        if ([IO.File]::Exists($Destination)) {
            [IO.File]::Replace($temporary, $Destination, [System.Management.Automation.Language.NullString]::Value)
        } else {
            [IO.File]::Move($temporary, $Destination)
        }
    } finally {
        if ([IO.File]::Exists($temporary)) { [IO.File]::Delete($temporary) }
    }
}
function Restore-Journal([string]$Root, [string]$Backup, $Entries) {
    $list = @($Entries)
    [array]::Reverse($list)
    foreach ($entry in $list) {
        if (-not (Test-AllowedPath $entry.path)) { throw 'Invalid recovery journal path.' }
        $dest = Join-Path $Root $entry.path
        Assert-NoReparse $dest
        $current = if (Test-Path -LiteralPath $dest -PathType Leaf) { Get-FileDigest $dest } else { '' }
        if ($current -eq $entry.oldHash) { continue }
        if ($current -ne $entry.newHash) { throw "File changed during update; recovery needs attention: $dest" }
        if ($entry.oldHash) {
            $saved = Join-Path (Join-Path $Backup 'files') $entry.path
            Assert-NoReparse $saved
            if ((Get-FileDigest $saved) -ne $entry.oldHash) { throw "Backup hash mismatch: $saved" }
            Set-VerifiedFile $saved $dest
        } else {
            Remove-Item -LiteralPath $dest -Force
        }
    }
}
function Test-BrowserUsesProfile([string]$CommandLine, [string]$Profile) {
    if (-not $CommandLine) { return $true }
    $pattern = '(?i)(?:^|\s)(?:"--user-data-dir=([^"]+)"|--user-data-dir="([^"]+)"|--user-data-dir=([^\s"]+))'
    foreach ($match in [regex]::Matches($CommandLine, $pattern)) {
        $value = @($match.Groups[1].Value, $match.Groups[2].Value, $match.Groups[3].Value) |
            Where-Object { $_ } | Select-Object -First 1
        try {
            $actual = [IO.Path]::GetFullPath($value).TrimEnd('\', '/')
            if ($actual.Equals($Profile.TrimEnd('\', '/'), [StringComparison]::OrdinalIgnoreCase)) { return $true }
        } catch { return $true }
    }
    return $false
}
function Remove-AccidentalProfile([string]$Root) {
    $profile = 'D:\Downloads\gmni'
    if (-not (Test-Path -LiteralPath $profile -PathType Container)) { return }
    try {
        Assert-NoReparse $profile
        if ($Root.StartsWith($profile + '\', [StringComparison]::OrdinalIgnoreCase) -or
            $Root.Equals($profile, [StringComparison]::OrdinalIgnoreCase)) { throw 'The profile overlaps the installation.' }
        # Chromium profile markers must both exist before anything is recycled.
        $state = Join-Path $profile 'Local State'
        $prefs = Join-Path $profile 'Default\Preferences'
        Assert-NoReparse $state
        Assert-NoReparse $prefs
        if (-not (Test-Path -LiteralPath $state -PathType Leaf) -or -not (Test-Path -LiteralPath $prefs -PathType Leaf)) {
            throw 'Chromium profile markers were not found.'
        }
        $stateJson = Get-Content -LiteralPath $state -Raw | ConvertFrom-Json
        $prefsJson = Get-Content -LiteralPath $prefs -Raw | ConvertFrom-Json
        if (-not $stateJson.profile -or -not $prefsJson.profile) { throw 'Profile metadata is unrecognized.' }
        $folders = New-Object 'System.Collections.Generic.Stack[string]'
        $folders.Push($profile)
        while ($folders.Count) {
            $folder = $folders.Pop()
            foreach ($item in @(Get-ChildItem -LiteralPath $folder -Force -ErrorAction Stop)) {
                if (($item.Attributes -band [IO.FileAttributes]::ReparsePoint) -ne 0) { throw 'The profile contains links.' }
                if ($item.PSIsContainer) { $folders.Push($item.FullName) }
            }
        }
        if ((Test-Path -LiteralPath (Join-Path $profile 'backend')) -or
            (Test-Path -LiteralPath (Join-Path $profile 'frontend'))) { throw 'The folder contains application files.' }
        $browsers = @(Get-CimInstance Win32_Process | Where-Object { $_.Name -match '^(msedge|chrome|brave)\.exe$' })
        foreach ($browser in $browsers) {
            if (Test-BrowserUsesProfile $browser.CommandLine $profile) {
                throw 'A browser may still be using the profile. Close it and retry cleanup later.'
            }
        }
        Add-Type -AssemblyName Microsoft.VisualBasic
        [Microsoft.VisualBasic.FileIO.FileSystem]::DeleteDirectory($profile,
            [Microsoft.VisualBasic.FileIO.UIOption]::OnlyErrorDialogs,
            [Microsoft.VisualBasic.FileIO.RecycleOption]::SendToRecycleBin)
        Write-Host 'Moved D:\Downloads\gmni to the Recycle Bin.' -ForegroundColor Green
    } catch {
        Write-Warning "The extra folder was left untouched. $($_.Exception.Message)"
    }
}
if ($LibraryOnly) { return }

$started = $null
$lock = $null
$backup = $null
$entries = @()
$installed = $false
$serverStopped = $false
$startedAt = [datetime]::MinValue
try {
    $package = Split-Path -Parent $MyInvocation.MyCommand.Path
    $payload = Join-Path $package 'payload'
    $manifestData = Get-Content -LiteralPath (Join-Path $package 'manifest.json') -Raw | ConvertFrom-Json
    $manifest = @($manifestData)
    if (-not $manifest.Count) { throw 'The update manifest is empty.' }
    $seen = @{}
    foreach ($file in $manifest) {
        if (-not (Test-AllowedPath $file.path) -or $file.sha256 -notmatch '^[a-f0-9]{64}$' -or $seen.ContainsKey($file.path)) {
            throw 'The update manifest contains an invalid or duplicate file.'
        }
        $seen[$file.path] = $true
        $source = Join-Path $payload $file.path
        Assert-NoReparse $source
        if (-not (Test-Path -LiteralPath $source -PathType Leaf) -or (Get-FileDigest $source) -ne $file.sha256) {
            throw "The update package is damaged: $($file.path)"
        }
    }
    if (-not $seen.ContainsKey('frontend/dist/index.html') -or -not $seen.ContainsKey('backend/server_standalone.py') -or
        -not $seen.ContainsKey('launch_app.ps1')) { throw 'The update package is incomplete.' }

    $candidates = @(Get-InstallCandidates)
    if (-not $candidates.Count) { throw 'No existing GMNI PRSM installation with its Python environment was found in the supported locations.' }
    if ($candidates.Count -gt 1) {
        Write-Host 'Several existing installations were found. Choose the one to update.'
        for ($i = 0; $i -lt $candidates.Count; $i++) { Write-Host "[$($i+1)] $($candidates[$i])" }
        $choice = Read-Host 'Enter the installation number'
        $number = 0
        if (-not [int]::TryParse($choice, [ref]$number) -or $number -lt 1 -or $number -gt $candidates.Count) { throw 'No valid installation selected.' }
        $root = $candidates[$number - 1]
    } else { $root = $candidates[0] }
    Assert-NoReparse $root
    $python = Join-Path $root 'backend\.venv\Scripts\python.exe'
    Assert-NoReparse $python
    & $python -c 'import sys; assert sys.version_info >= (3, 10)' 
    if ($LASTEXITCODE -ne 0) { throw 'The existing Python environment is not usable.' }
    foreach ($file in $manifest) { Assert-NoReparse (Join-Path $root $file.path) }
    Write-Host "Updating $root" -ForegroundColor Cyan
    $lockPath = Join-Path $root '.gmni-update.lock'
    Assert-NoReparse $lockPath
    $lock = [IO.File]::Open($lockPath, [IO.FileMode]::OpenOrCreate, [IO.FileAccess]::ReadWrite, [IO.FileShare]::None)
    $backupParent = Join-Path $root '.gmni-update-backups'
    Assert-NoReparse $backupParent
    if (Test-Path -LiteralPath $backupParent) {
        foreach ($old in @(Get-ChildItem -LiteralPath $backupParent -Directory -Force)) {
            Assert-NoReparse $old.FullName
            $marker = Join-Path $old.FullName 'pending.json'
            Assert-NoReparse $marker
            if (Test-Path -LiteralPath $marker -PathType Leaf) {
                $recoveryData = Get-Content -LiteralPath $marker -Raw | ConvertFrom-Json
                $recovery = @($recoveryData)
                foreach ($entry in $recovery) {
                    if (-not (Test-AllowedPath $entry.path) -or $entry.newHash -notmatch '^[a-f0-9]{64}$' -or
                        ($entry.oldHash -and $entry.oldHash -notmatch '^[a-f0-9]{64}$')) { throw "Invalid recovery journal: $marker" }
                }
                Stop-OwnedServer $root
                Restore-Journal $root $old.FullName $recovery
                Move-Item -LiteralPath $marker -Destination (Join-Path $old.FullName 'rolled-back.json')
                Write-Warning "Recovered an interrupted update from $($old.FullName)."
            }
        }
    }
    Stop-OwnedServer $root
    $serverStopped = $true
    $backup = Join-Path $backupParent ((Get-Date -Format 'yyyyMMdd-HHmmss') + '-' + [guid]::NewGuid().ToString('N'))
    New-Item -ItemType Directory -Path $backup -Force | Out-Null
    foreach ($file in $manifest) {
        $dest = Join-Path $root $file.path
        $oldHash = if (Test-Path -LiteralPath $dest -PathType Leaf) { Get-FileDigest $dest } else { '' }
        if ($oldHash -eq $file.sha256) { continue }
        if ($oldHash) {
            $saved = Join-Path (Join-Path $backup 'files') $file.path
            New-Item -ItemType Directory -Path (Split-Path -Parent $saved) -Force | Out-Null
            [IO.File]::Copy($dest, $saved, $false)
            if ((Get-FileDigest $saved) -ne $oldHash) { throw "Backup verification failed: $dest" }
        }
        $entries += [pscustomobject]@{ path = $file.path; oldHash = $oldHash; newHash = $file.sha256 }
    }
    $journal = Join-Path $backup 'pending.json'
    ConvertTo-Json -InputObject @($entries) -Depth 5 | Set-Content -LiteralPath $journal -Encoding UTF8
    foreach ($entry in $entries) {
        $dest = Join-Path $root $entry.path
        Assert-NoReparse $dest
        New-Item -ItemType Directory -Path (Split-Path -Parent $dest) -Force | Out-Null
        $current = if (Test-Path -LiteralPath $dest -PathType Leaf) { Get-FileDigest $dest } else { '' }
        if ($current -ne $entry.oldHash) { throw "File changed during update: $dest" }
        Set-VerifiedFile (Join-Path $payload $entry.path) $dest
        if ((Get-FileDigest $dest) -ne $entry.newHash) { throw "Copy verification failed: $dest" }
    }

    # Exercise the installed offline speech engine before launching the app.
    $voiceScript = Join-Path $root 'backend\app\windows_speech.ps1'
    $waveTest = Join-Path $backup 'voice-test.wav'
    'GMNI PRSM offline voice test.' | & "$env:SystemRoot\System32\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -NonInteractive -ExecutionPolicy Bypass -File $voiceScript -OutputPath $waveTest
    if ($LASTEXITCODE -ne 0 -or -not (Test-Path -LiteralPath $waveTest -PathType Leaf)) {
        Write-Warning 'Windows offline speech synthesis could not be verified.'
    } else {
        $bytes = [IO.File]::ReadAllBytes($waveTest)
        if ($bytes.Length -lt 44 -or [Text.Encoding]::ASCII.GetString($bytes, 0, 4) -ne 'RIFF') {
            Write-Warning 'Windows speech returned an invalid WAV file.'
        }
        Remove-Item -LiteralPath $waveTest -Force
    }
    & "$env:SystemRoot\System32\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -NonInteractive -ExecutionPolicy Bypass -File $voiceScript -AudibleTest
    if ($LASTEXITCODE -ne 0) { Write-Warning 'The Windows audible voice test failed. Browser voices may still work.' }
    $env:GMNI_DISABLE_LOCAL_POCKET_TTS = '1'
    $env:GMNI_CLOUD_ONLY = '1'
    $env:ALX_HOST = '127.0.0.1'
    $env:ALX_PORT = '8430'
    $env:PORT = '8430'
    $serverScript = Join-Path $root 'backend\server_standalone.py'
    $startedAt = [datetime]::UtcNow
    $started = Start-Process -FilePath $python -ArgumentList @('"' + $serverScript + '"') -WorkingDirectory $root -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $backup 'startup-out.log') -RedirectStandardError (Join-Path $backup 'startup-error.log')
    $ready = $false
    for ($i = 0; $i -lt 90; $i++) {
        try {
            $health = Invoke-RestMethod -Uri 'http://127.0.0.1:8430/api/health' -TimeoutSec 2
            $owner = Get-PortOwner
            if ($health.ok -and $health.app -like 'GMNI PRSM*' -and (Test-OwnedServer $owner $root)) { $ready = $true; break }
        } catch {}
        Start-Sleep -Seconds 1
    }
    if (-not $ready) { throw "Startup verification failed. See $backup" }
    Move-Item -LiteralPath $journal -Destination (Join-Path $backup 'completed.json')
    $installed = $true
    Write-Host "Update verified. Backup: $backup" -ForegroundColor Green
    Remove-AccidentalProfile $root
    $launcher = Join-Path $root 'launch_app.ps1'
    try {
        Start-Process -FilePath "$env:SystemRoot\System32\WindowsPowerShell\v1.0\powershell.exe" -ArgumentList @('-NoProfile','-ExecutionPolicy','Bypass','-File',('"' + $launcher + '"')) -WindowStyle Hidden
    } catch { Write-Warning "Open GMNI PRSM using its usual shortcut. $($_.Exception.Message)" }
    Write-Host 'GMNI PRSM is ready.' -ForegroundColor Green
} catch {
    $problem = $_
    if (-not $installed -and $backup -and (Test-Path -LiteralPath (Join-Path $backup 'pending.json'))) {
        try {
            $owner = Get-PortOwner
            if ($owner -and (Test-OwnedServer $owner $root)) { Stop-OwnedServer $root }
            Stop-StartedServer $started $startedAt $root
            Restore-Journal $root $backup $entries
            Move-Item -LiteralPath (Join-Path $backup 'pending.json') -Destination (Join-Path $backup 'rolled-back.json')
            Write-Warning 'The update was rolled back.'
        } catch { Write-Warning "Recovery needs attention. Preserve $backup. $($_.Exception.Message)" }
    }
    if ($serverStopped -and $root -and -not (Get-PortOwner)) {
        $oldLauncher = Join-Path $root 'launch_app.ps1'
        if (Test-Path -LiteralPath $oldLauncher -PathType Leaf) {
            try {
                Start-Process -FilePath "$env:SystemRoot\System32\WindowsPowerShell\v1.0\powershell.exe" -ArgumentList @('-NoProfile','-ExecutionPolicy','Bypass','-File',('"' + $oldLauncher + '"')) -WindowStyle Hidden
            } catch { Write-Warning 'Open GMNI PRSM using its usual shortcut.' }
        }
    }
    Write-Host "Update failed: $($problem.Exception.Message)" -ForegroundColor Red
    exit 1
} finally {
    if ($lock) { $lock.Dispose() }
}
