@echo off
title GMNI PRSM - PC Specs & Power-Save Diagnostics
echo ============================================================
echo   GMNI PRSM - Read-Only PC Specs ^& Crash Diagnostics
echo ============================================================
echo.
echo Gathering your PC specs, GPU, power settings, and crash logs...
echo (This is 100%% read-only and will not change anything on your PC.)
echo.

powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$out = Join-Path ([Environment]::GetFolderPath('Desktop')) 'PC-Diagnostics-Report.txt';" ^
  "$sb = New-Object System.Text.StringBuilder;" ^
  "function Add($t){ [void]$sb.AppendLine($t) };" ^
  "Add ('=== PC DIAGNOSTICS REPORT (' + (Get-Date -Format 'yyyy-MM-dd HH:mm:ss') + ') ===');" ^
  "Add '';" ^
  "Add '--- 1. OS & SYSTEM ---';" ^
  "$os = Get-CimInstance Win32_OperatingSystem;" ^
  "$cs = Get-CimInstance Win32_ComputerSystem;" ^
  "Add ('OS: ' + $os.Caption + ' | Version: ' + $os.Version + ' | Build: ' + $os.BuildNumber);" ^
  "Add ('Manufacturer: ' + $cs.Manufacturer + ' | Model: ' + $cs.Model);" ^
  "Add ('Total RAM (GB): ' + [math]::Round($cs.TotalPhysicalMemory / 1GB, 2));" ^
  "Add ('Free RAM (GB): ' + [math]::Round($os.FreePhysicalMemory / 1MB, 2));" ^
  "Add '';" ^
  "Add '--- 2. CPU ---';" ^
  "Get-CimInstance Win32_Processor | ForEach-Object { Add ($_.Name + ' | Cores: ' + $_.NumberOfCores + ' | Threads: ' + $_.NumberOfLogicalProcessors + ' | MaxClockMHz: ' + $_.MaxClockSpeed) };" ^
  "Add '';" ^
  "Add '--- 3. GPU / DISPLAY ADAPTERS ---';" ^
  "Get-CimInstance Win32_VideoController | ForEach-Object { Add ($_.Name + ' | Driver: ' + $_.DriverVersion + ' | DriverDate: ' + $_.DriverDate + ' | VRAM(GB): ' + [math]::Round($_.AdapterRAM / 1GB, 2) + ' | Status: ' + $_.Status + ' | Resolution: ' + $_.CurrentHorizontalResolution + 'x' + $_.CurrentVerticalResolution + '@' + $_.CurrentRefreshRate + 'Hz') };" ^
  "Add '';" ^
  "Add '--- 4. MOTHERBOARD & BIOS ---';" ^
  "$mb = Get-CimInstance Win32_BaseBoard; $bios = Get-CimInstance Win32_BIOS;" ^
  "Add ('Board: ' + $mb.Manufacturer + ' ' + $mb.Product);" ^
  "Add ('BIOS: ' + $bios.SMBIOSBIOSVersion + ' (' + $bios.ReleaseDate + ')');" ^
  "Add '';" ^
  "Add '--- 5. DRIVES & FREE SPACE ---';" ^
  "Get-CimInstance Win32_LogicalDisk -Filter 'DriveType=3' | ForEach-Object { Add ($_.DeviceID + ' ' + $_.VolumeName + ' | Free: ' + [math]::Round($_.FreeSpace/1GB,2) + ' GB / Total: ' + [math]::Round($_.Size/1GB,2) + ' GB') };" ^
  "Add '';" ^
  "Add '--- 6. ACTIVE POWER PLAN & SLEEP TIMEOUTS ---';" ^
  "Add ((powercfg /getactivescheme) -join \"`r`n\");" ^
  "Add ((powercfg /query SCHEME_CURRENT SUB_VIDEO VIDEOIDLE) -join \"`r`n\");" ^
  "Add ((powercfg /query SCHEME_CURRENT SUB_SLEEP STANDBYIDLE) -join \"`r`n\");" ^
  "Add '';" ^
  "Add '--- 7. RECENT DISPLAY DRIVER / GPU / POWER / CRASH EVENTS (LAST 7 DAYS) ---';" ^
  "$since = (Get-Date).AddDays(-7);" ^
  "$ev = Get-WinEvent -FilterHashtable @{LogName='System'; StartTime=$since} -ErrorAction SilentlyContinue | Where-Object { $_.ProviderName -match 'Display|nvlddmkm|amdkmdag|igfx|Kernel-Power|WHEA|ACPI|Thermal' -or $_.Id -in @(41,42,107,506,507,4101,6008) } | Select-Object -First 35;" ^
  "if ($ev) { $ev | ForEach-Object { Add ($_.TimeCreated.ToString('yyyy-MM-dd HH:mm:ss') + ' | ID:' + $_.Id + ' | ' + $_.ProviderName + ' | ' + (($_.Message -replace '\s+',' ').Substring(0, [Math]::Min(220, ($_.Message -replace '\s+',' ').Length)))) } } else { Add 'No matching System power/GPU crash events found in last 7 days.' };" ^
  "Add '';" ^
  "Add '--- 8. GMNI PRSM FOLDER & PYTHON CHECK ---';" ^
  "foreach ($p in @('D:\Downloads\GMNI PRSM', 'D:\Downloads\GMNI')) { if (Test-Path $p) { Add ('EXISTS: ' + $p); if (Test-Path (Join-Path $p '.venv\Scripts\python.exe')) { $pyv = & (Join-Path $p '.venv\Scripts\python.exe') --version 2>&1; Add ('  venv python: ' + $pyv) } } else { Add ('NOT FOUND: ' + $p) } };" ^
  "Add '';" ^
  "Add '--- 9. TOP 10 MEMORY-USING PROCESSES RIGHT NOW ---';" ^
  "Get-Process | Sort-Object WorkingSet64 -Descending | Select-Object -First 10 | ForEach-Object { Add ($_.ProcessName + ' | RAM(MB): ' + [math]::Round($_.WorkingSet64/1MB,1) + ' | CPU(s): ' + [math]::Round($_.CPU,1)) };" ^
  "[System.IO.File]::WriteAllText($out, $sb.ToString(), [System.Text.Encoding]::UTF8);" ^
  "Write-Host ('Saved report to: ' + $out) -ForegroundColor Green;" ^
  "Start-Process notepad.exe $out"

echo.
echo Done! A file called PC-Diagnostics-Report.txt was saved to your Desktop
echo and opened in Notepad. Send that text file to Matt!
echo.
pause
