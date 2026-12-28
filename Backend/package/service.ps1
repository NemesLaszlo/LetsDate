<#
.SYNOPSIS
Installs LetsDate as a Windows service, updates it, and removes it.

.DESCRIPTION
In a PowerShell that was started as administrator:

  ./service.ps1 install                          installs it, or updates it to the version in the folder of this script
  ./service.ps1 install -DataFolder D:\LetsDate  the first time: keeps the data in this folder
  ./service.ps1 remove                           removes the service and the program. The settings and the data stay

It belongs into the folder that publish.ps1 made. For an update, copy the new folder to the server and run "install" there. You can run both
commands as often as you like, also to finish what was interrupted.

  C:\Program Files\LetsDate                      the program. The service can read it but not change it
  C:\Program Files\LetsDate\appsettings.json     the settings, with an explanation of each. An update adds the new ones and keeps your values
  C:\ProgramData\LetsDate                        the data: the database and the files of the members. This is what a backup needs
  C:\ProgramData\LetsDate\logs                   the log, a file for each day

  Restart-Service LetsDate                       after a change of the settings
  Stop-Service LetsDate                          stops it until the next start of the computer

After a change of DataFolder in the settings, run "install" again: it gives the service the right to write there.

The service runs under an account that Windows makes for it. If it needs one of your domain, for example because the database knows it by that
account, choose it in the window "Services" (LetsDate, Properties, Log On), and run "install" again: it gives that account its rights. An update
keeps it.

If Windows does not allow scripts: powershell -ExecutionPolicy Bypass -File service.ps1 install
service.sh does the same for Linux.
#>
param(
    [ValidateSet('', 'install', 'remove')]
    [string] $Action = '',
    [string] $DataFolder = ''
)
$ErrorActionPreference = 'Stop'

$name = 'LetsDate'
# Windows makes this account for the service. It has no password and no rights on this computer except those that this script gives it.
$account = "NT SERVICE\$name"
$program = Join-Path $env:ProgramFiles $name
$settings = Join-Path $program 'appsettings.json'
# The names of all files that an installation brought. An update and a removal delete these and no others: a certificate or a data folder that
# somebody put next to the program stays.
$list = Join-Path $program 'package-files.txt'

function Stop-WithMessage([string[]] $Lines) {
    Write-Host ''
    $Lines | ForEach-Object { Write-Host $_ -ForegroundColor Red }
    exit 1
}

# Runs one of the programs of Windows and stops when it says no. They report that with their exit code, which PowerShell does not look at.
function Invoke-Tool([string] $Tool, [string[]] $Arguments) {
    $output = & $Tool $Arguments
    if ($LASTEXITCODE -ne 0) { Stop-WithMessage (@("$Tool $Arguments") + $output) }
}

function Get-ServiceInfo { Get-CimInstance Win32_Service -Filter "Name='$name'" }

# Stops the service and switches it off. Otherwise a restart of the computer in this moment, or Windows itself after a crash, would start a
# program of which only half is there.
function Disable-LetsDate {
    $service = Get-ServiceInfo
    if (-not $service) { return }
    Set-Service $name -StartupType Disabled
    Stop-Service $name
    # Windows says "stopped" a moment before the process ends, and until then its files cannot be replaced.
    if ($service.ProcessId) { Wait-Process -Id $service.ProcessId -Timeout 60 -ErrorAction Ignore }
}

function Remove-Program {
    if (-not (Test-Path -LiteralPath $list)) { return }
    foreach ($file in [IO.File]::ReadAllLines($list)) { Remove-Item -LiteralPath (Join-Path $program $file) -Force -ErrorAction Ignore }
    # The folders that are empty now, the inner ones first.
    Get-ChildItem -LiteralPath $program -Recurse -Directory | Sort-Object { $_.FullName.Length } -Descending |
        Where-Object { -not (Get-ChildItem -LiteralPath $_.FullName -Force) } | ForEach-Object { Remove-Item -LiteralPath $_.FullName }
}

# Only Windows itself and administrators can do everything, and the service what $Right says. Nobody else can look into the folder: there may be
# passwords in the settings, and the data is private. S-1-5-18 and S-1-5-32-544 are "SYSTEM" and "Administrators", which have other names in a
# Windows that speaks another language. (OI)(CI) means: also for all files and folders below.
function Protect-Folder([string] $Folder, [string] $Right) {
    Invoke-Tool icacls.exe @($Folder, '/inheritance:r', '/grant:r', '*S-1-5-18:(OI)(CI)F', '*S-1-5-32-544:(OI)(CI)F', "${account}:(OI)(CI)$Right")
}

# The folder that the settings name. A relative path starts at the program.
function Get-DataFolder {
    $found = [regex]::Match([IO.File]::ReadAllText($settings), '(?m)^\s*"DataFolder":\s*"(.*?)"')
    $folder = if ($found.Groups[1].Value) { $found.Groups[1].Value.Replace('\\', '\') } else { 'data' }
    [IO.Path]::GetFullPath([IO.Path]::Combine($program, $folder))
}

# Writes the settings of a new installation: where the data is, and a log in files, because nobody sees the console of a service. The template
# has that log as an example behind slashes.
function New-Settings([string] $Folder) {
    $path = $Folder.Replace('\', '\\')
    $text = [IO.File]::ReadAllText((Join-Path $PSScriptRoot 'appsettings.json'))
    $text = $text.Replace('  "DataFolder": "data",', "  `"DataFolder`": `"$path`",")
    $log = [regex]::Match($text, '(?m)^ *// "WriteTo": \[\r?\n( *// .*\r?\n)*? *// \],')
    if ($log.Success) {
        $text = $text.Replace($log.Value, ($log.Value -replace '(?m)^( *)// ', '$1').Replace('"logs/', "`"$path\\logs\\"))
    }
    [IO.File]::WriteAllText($settings, $text)
}

function Show-Log([string] $Folder) {
    $log = Get-ChildItem -Path (Join-Path $Folder 'logs\*.log') -ErrorAction Ignore | Sort-Object LastWriteTime | Select-Object -Last 1
    if ($log) {
        Write-Host "The end of $($log.FullName):"
        Get-Content -LiteralPath $log.FullName -Tail 15 -Encoding UTF8 | ForEach-Object { Write-Host "  $_" }
    }
}

function Install-LetsDate {
    # 1. Is everything there? The page is missing after a "dotnet publish" by hand, and the application would run without its pages.
    foreach ($file in 'LetsDate.exe', 'appsettings.json', 'appsettings.template.json', 'wwwroot\Frontend\index.html') {
        if (-not (Test-Path -LiteralPath (Join-Path $PSScriptRoot $file))) {
            Stop-WithMessage "$PSScriptRoot\$file is missing. Run service.ps1 in the folder publish\win-x64 or publish\win-arm64 that publish.ps1 made."
        }
    }
    $isNew = -not (Test-Path -LiteralPath $settings)
    if ($DataFolder) {
        if (-not $isNew -and (Get-DataFolder).TrimEnd('\') -ne $DataFolder.TrimEnd('\')) {
            Stop-WithMessage "The data is in $(Get-DataFolder). To move it: stop the service, copy the folder, change DataFolder in",
                "$settings, and run install without -DataFolder."
        }
        # This folder gets rights of its own, and with a whole drive that would lock out everybody who uses it.
        if ($DataFolder -notmatch '^([A-Za-z]:|\\\\[^\\]+\\[^\\]+)\\[^\\]') { Stop-WithMessage 'DataFolder needs a full path to a folder, such as D:\LetsDate' }
    }

    # 2. The service. It stays switched off until everything is in its place.
    Write-Host "Installing LetsDate in $program ..."
    Disable-LetsDate
    if (-not (Get-ServiceInfo)) {
        # The quotation marks belong to the path: without them, Windows would look for a program C:\Program.exe first.
        New-Service -Name $name -DisplayName $name -Description 'The LetsDate server' -BinaryPathName "`"$program\LetsDate.exe`"" -StartupType Disabled | Out-Null
    }
    # A new service runs as LocalSystem, which may do everything. If you chose another account later, it stays.
    if ((Get-ServiceInfo).StartName -eq 'LocalSystem') { Invoke-Tool sc.exe @('config', $name, 'obj=', $account) }
    # The account that gets the rights below. Windows shows one of this computer as ".\name", which icacls does not know.
    $script:account = (Get-ServiceInfo).StartName -replace '^\.\\', "$env:COMPUTERNAME\"

    # 3. The program.
    New-Item -ItemType Directory -Force $program | Out-Null
    Protect-Folder $program 'RX'
    if ($PSScriptRoot -ne $program) {
        Remove-Program
        # Not the settings, and not what the application wrote if somebody tried it out in this folder.
        $files = Get-ChildItem -LiteralPath $PSScriptRoot -Recurse -File | ForEach-Object { $_.FullName.Substring($PSScriptRoot.Length + 1) } |
            Where-Object { $_ -notlike 'appsettings.json*' -and $_ -notlike 'data\*' -and $_ -ne 'package-files.txt' }
        [IO.File]::WriteAllLines($list, [string[]] $files)
        foreach ($file in $files) {
            $target = Join-Path $program $file
            New-Item -ItemType Directory -Force (Split-Path $target) | Out-Null
            Copy-Item -LiteralPath (Join-Path $PSScriptRoot $file) $target
        }
    }

    # 4. The settings. Only the first time; from then on they are yours. If you filled in the file in this folder before, it is taken with that.
    if ($isNew) { New-Settings $(if ($DataFolder) { $DataFolder } else { Join-Path $env:ProgramData $name }) }

    # 5. The data folder. One that is there already keeps its rights, and the service gets its own in addition.
    $data = Get-DataFolder
    if (Test-Path -LiteralPath $data) {
        Invoke-Tool icacls.exe @($data, '/grant', "${account}:(OI)(CI)M")
        if ($isNew) {
            Write-Host "$data was there already, and others may have rights on it. The data of the members will be in it, so check who:"
            Write-Host "  icacls `"$data`""
        }
    }
    else {
        New-Item -ItemType Directory $data | Out-Null
        Protect-Folder $data 'M'
    }

    # 6. The settings and the database, brought up to date by you and not by the service:
    # - Windows gives a service about 30 seconds until it answers, and a large database can take longer. Now it has all the time it needs.
    # - New settings of this version go into the file, which the service may not write.
    # - If a setting is wrong or .NET is missing, you see the reason here. A service has no window to say it.
    # A database that knows you by your Windows login has to let both in: you for this step, and the service. Other computers see the service as
    # this computer, or as the account of the domain if you chose one.
    Write-Host 'Checking the settings and updating the database ...'
    Push-Location -LiteralPath $data
    try { & "$program\LetsDate.exe" database migrations migrate } finally { Pop-Location }
    if ($LASTEXITCODE -ne 0) {
        Stop-WithMessage 'LetsDate cannot start, and is switched off now. The reason is above.',
            "The settings are in $settings. Correct them and run the same command again.",
            'If .NET is missing, install the ASP.NET Core Runtime 10: https://dotnet.microsoft.com/download/dotnet/10.0'
    }

    # 7. How Windows runs it. "delayed-auto" starts it with the computer, but after the others: a database on this computer is there then, and
    # the 30 seconds are not used up while everything starts at once. After a crash Windows starts it again, twice after 10 seconds and from
    # then on after a minute; a day without a crash counts as a new beginning. "failureflag" does the same when the application ends with an error.
    Invoke-Tool sc.exe @('config', $name, 'start=', 'delayed-auto')
    Invoke-Tool sc.exe @('failure', $name, 'reset=', '86400', 'actions=', 'restart/10000/restart/10000/restart/60000')
    Invoke-Tool sc.exe @('failureflag', $name, '1')

    # 8. The start. Windows says "running" a moment before the application listens, so wait for that.
    Write-Host 'Starting LetsDate ...'
    $ports = $null
    try {
        Start-Service $name
        for ($i = 0; $i -lt 30 -and -not $ports; $i++) {
            Start-Sleep -Seconds 1
            $process = (Get-ServiceInfo).ProcessId
            if ($process) { $ports = Get-NetTCPConnection -State Listen -OwningProcess $process -ErrorAction Ignore }
        }
    }
    catch { Write-Host $_ }
    if (-not $ports) {
        Disable-LetsDate
        Show-Log $data
        Stop-WithMessage 'LetsDate did not start, and is switched off now. Correct the reason and run the same command again.',
            "If you see no reason here, start $program\LetsDate.exe in this window: it says it, and Ctrl+C stops it."
    }

    # 9. Where it is.
    Write-Host @"

LetsDate runs. With the settings it comes with, it answers only on this computer: http://localhost:5100
Open it now and create the administrator: the first visitor can do that, whoever it is.

  Settings:  $settings      another port: HttpSettings, Urls
  Restart:   Restart-Service LetsDate      after a change of the settings
  Log:       $data\logs
  Data:      $data      this is what a backup needs

For other computers, put a web server with HTTPS on this one, such as IIS or nginx, that passes the requests on to that address.
"@
}

function Remove-LetsDate {
    $data = if (Test-Path -LiteralPath $settings) { Get-DataFolder }
    Disable-LetsDate
    if (Get-ServiceInfo) { Invoke-Tool sc.exe @('delete', $name) }
    Remove-Program
    Remove-Item -LiteralPath $list -ErrorAction Ignore

    Write-Host 'The service and the program are removed.'
    # Windows keeps a service in its list as long as another program looks at it.
    if (Get-ServiceInfo) { Write-Host 'Windows still lists the service. Close the window "Services" and the Task Manager, then it disappears.' }
    if ($data) {
        Write-Host @"
The settings in $program and the data in $data are still there. "install" would go on with them.

WARNING: This deletes the settings, the database and the files of the members, and nothing brings them back:
  Remove-Item -Recurse '$program', '$data'
"@
    }
}

if (-not $Action) { Stop-WithMessage 'Usage: ./service.ps1 install [-DataFolder <folder>]', '       ./service.ps1 remove' }
if ($env:OS -ne 'Windows_NT') { Stop-WithMessage 'This is the script for Windows. On Linux: sudo bash service.sh install' }
$user = New-Object Security.Principal.WindowsPrincipal ([Security.Principal.WindowsIdentity]::GetCurrent())
if (-not $user.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
    Stop-WithMessage 'Only an administrator can do this. Right-click PowerShell in the start menu, choose "Run as administrator", and try again.'
}
if ($Action -eq 'install') { Install-LetsDate } else { Remove-LetsDate }
