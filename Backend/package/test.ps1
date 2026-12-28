<#
.SYNOPSIS
Tests service.ps1: installs LetsDate as a real Windows service, updates it, breaks it, and removes it with everything it had.

.DESCRIPTION
In a PowerShell that was started as administrator:

  ./publish.ps1 win-x64
  ./test.ps1 publish\win-x64

For a virtual machine, a runner of GitHub or another computer that you can throw away. It needs the ASP.NET Core Runtime 10 and the free port
5100. Where LetsDate is installed already it does nothing, because at the end it deletes the settings and the data.

service.ps1 runs in the same PowerShell as this test. Test both, because a Windows Server has only the first one: powershell.exe and pwsh.exe.

Exit code 0: everything is right. 1: something is wrong, marked with FAILED. test.sh does the same for Linux.
#>
param([Parameter(Mandatory)] [string] $Package)
$ErrorActionPreference = 'Stop'

$program = "$env:ProgramFiles\LetsDate"
$settings = "$program\appsettings.json"
$data = "$env:ProgramData\LetsDate"
$port = 5199 # the port that the test writes into the settings
$shell = (Get-Process -Id $PID).Path

$user = New-Object Security.Principal.WindowsPrincipal ([Security.Principal.WindowsIdentity]::GetCurrent())
if (-not $user.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) { throw 'Only an administrator can run this test.' }
if (-not (Test-Path -LiteralPath "$Package\service.ps1")) { throw "$Package is not a folder that publish.ps1 made." }
if ((Test-Path $program) -or (Test-Path $data) -or (Get-Service LetsDate -ErrorAction Ignore)) {
    throw 'LetsDate is installed here. This test deletes LetsDate and its data, so it does not run on this computer.'
}

$work = Join-Path ([IO.Path]::GetTempPath()) "letsdate-test-$PID"
$copy = "$work\a folder with spaces"
New-Item -ItemType Directory $work | Out-Null
Copy-Item -LiteralPath $Package $copy -Recurse
$script:failures = 0
$script:output = ''

# Runs a check, and says whether it is true.
function Assert-That([string] $What, [scriptblock] $Check) {
    $problem = ''
    $right = try { [bool](& $Check) } catch { $problem = "$_"; $false }
    if ($right) { Write-Host "ok      $What"; return }
    Write-Host "FAILED  $What $problem"
    $script:failures++
}
# Runs service.ps1, and says whether it worked. What it wrote is in $output.
function Invoke-Service([string] $Action, [string] $Folder = $copy) {
    $file = "$work\output.txt"
    $process = Start-Process $shell "-NoProfile -ExecutionPolicy Bypass -File `"$Folder\service.ps1`" $Action" -Wait -PassThru -NoNewWindow `
        -RedirectStandardOutput $file -RedirectStandardError "$work\errors.txt"
    $script:output = [IO.File]::ReadAllText($file) + [IO.File]::ReadAllText("$work\errors.txt")
    $process.ExitCode -eq 0
}
function Show-Output { $script:output -split "`r?`n" | ForEach-Object { Write-Host "        $_" } }
function Test-Answer([int] $Port, [string] $Path = '/health/ready') {
    try { (Invoke-WebRequest "http://localhost:$Port$Path" -UseBasicParsing -TimeoutSec 5).StatusCode -eq 200 } catch { $false }
}
function Get-ServiceInfo { Get-CimInstance Win32_Service -Filter "Name='LetsDate'" }
# Who has rights on a file or folder, as the numbers of Windows, which are the same in every language.
function Get-Rights([string] $Path) {
    (Get-Acl -LiteralPath $Path).GetAccessRules($true, $true, [Security.Principal.SecurityIdentifier])
}
function Test-OnlyOurs([string] $Path) {
    $ours = 'S-1-5-18', 'S-1-5-32-544', $serviceId
    -not (Get-Rights $Path | Where-Object { $_.IdentityReference.Value -notin $ours })
}
function Edit-Settings([string] $From, [string] $To) {
    $text = [IO.File]::ReadAllText($settings)
    if (-not $text.Contains($From)) { throw "The settings do not have: $From" }
    [IO.File]::WriteAllText($settings, $text.Replace($From, $To))
}

try {
    Write-Host 'The first installation'
    Assert-That 'installs, from a path with spaces' { Invoke-Service install }
    if ($script:failures) { throw 'Without a service the other checks say nothing.' }
    $serviceId = (New-Object Security.Principal.NTAccount 'NT SERVICE\LetsDate').Translate([Security.Principal.SecurityIdentifier]).Value
    Assert-That 'the server is ready' { Test-Answer 5100 }
    Assert-That 'the pages are there' { Test-Answer 5100 '/' }
    Assert-That 'the service has an account of its own' { (Get-ServiceInfo).StartName -eq 'NT SERVICE\LetsDate' }
    Assert-That 'the process belongs to it' {
        $process = Get-CimInstance Win32_Process -Filter "ProcessId=$((Get-ServiceInfo).ProcessId)"
        (Invoke-CimMethod $process -MethodName GetOwnerSid).Sid -eq $serviceId
    }
    Assert-That 'it starts together with the computer' { (Get-ServiceInfo).StartMode -eq 'Auto' -and (Get-ServiceInfo).DelayedAutoStart }
    Assert-That 'the path of the program is in quotation marks' { (Get-ServiceInfo).PathName -eq "`"$program\LetsDate.exe`"" }
    Assert-That 'the database is in the data folder' { Test-Path "$data\letsdate.db" }
    Assert-That 'the log is there' { Get-Content "$data\logs\*.log" | Select-String 'ready and listens' }
    Assert-That 'nobody else can look into the program folder' { Test-OnlyOurs $program }
    Assert-That 'nobody else can read the settings' { Test-OnlyOurs $settings }
    Assert-That 'nobody else can look into the data folder' { Test-OnlyOurs $data }
    Assert-That 'the service cannot change its program or its settings' {
        $write = [Security.AccessControl.FileSystemRights]'Write, Delete, DeleteSubdirectoriesAndFiles, ChangePermissions, TakeOwnership'
        -not ($program, $settings, "$program\LetsDate.dll" | ForEach-Object { Get-Rights $_ } |
            Where-Object { $_.IdentityReference.Value -eq $serviceId -and ($_.FileSystemRights -band $write) })
    }

    Write-Host 'An update'
    # What an administrator changed, a setting that the version before did not have, and a file that the new version no longer has. The log level
    # shows in the log how the application stops.
    Edit-Settings 'http://localhost:5100' "http://localhost:$port"
    Edit-Settings '    "Port": 587,' ''
    Edit-Settings '"Microsoft": "Warning"' '"Microsoft": "Information"'
    'old.dll', 'own-certificate.pfx' | ForEach-Object { New-Item "$program\$_" | Out-Null }
    New-Item "$data\marker" | Out-Null
    Add-Content "$program\package-files.txt" 'old.dll'
    Assert-That 'installs over the version that runs' { Invoke-Service install }
    Assert-That 'it answers on the port of the changed settings' { Test-Answer $port }
    Assert-That 'the new setting is in the file' { [IO.File]::ReadAllText($settings).Contains('"Port": 587') }
    Assert-That 'there is a copy of the settings from before' { Test-Path "$settings.backup.*" }
    Assert-That 'nobody else can read that copy' { Test-OnlyOurs (Get-Item "$settings.backup.*" | Select-Object -First 1).FullName }
    Assert-That 'the log still goes to the data folder' { [IO.File]::ReadAllText($settings).Contains('LetsDate\\logs\\letsdate-.log') }
    Assert-That 'the old file is gone' { -not (Test-Path "$program\old.dll") }
    Assert-That 'a file that somebody put there is still there' { Test-Path "$program\own-certificate.pfx" }
    Assert-That 'the data is still there' { Test-Path "$data\marker" }

    Write-Host 'A crash and a stop'
    Stop-Process -Id (Get-ServiceInfo).ProcessId -Force
    Assert-That 'it is back after a crash' {
        for ($i = 0; $i -lt 40 -and -not (Test-Answer $port); $i++) { Start-Sleep -Seconds 1 }
        Test-Answer $port
    }
    Assert-That 'it stops' { Stop-Service LetsDate; (Get-Service LetsDate).Status -eq 'Stopped' }
    Assert-That 'the stop was clean' { (Get-ServiceInfo).ExitCode -eq 0 }
    Assert-That 'the log says that it stopped' { Get-Content "$data\logs\*.log" | Select-String 'shutting down' }
    Assert-That 'it does not answer any more' { -not (Test-Answer $port '/health/live') }

    Write-Host 'A wrong setting'
    Edit-Settings '"Type": "Sqlite"' '"Type": "Nonsense"'
    Assert-That 'the installation says no' { -not (Invoke-Service install) }
    Assert-That 'it names the setting' { $script:output.Contains('DatabaseSettings:Type') }
    Assert-That 'the service is switched off' { (Get-ServiceInfo).StartMode -eq 'Disabled' -and (Get-ServiceInfo).State -eq 'Stopped' }
    Edit-Settings '"Type": "Nonsense"' '"Type": "Sqlite"'
    Assert-That 'it runs again after the correction' { Invoke-Service install }

    Write-Host 'A port that another program has'
    Stop-Service LetsDate
    $other = New-Object Net.Sockets.TcpListener ([Net.IPAddress]::Loopback, $port)
    $other.Start()
    Assert-That 'the installation says no' { -not (Invoke-Service install) }
    Assert-That 'it shows the reason from the log' { $script:output.Contains('cannot start (addresses)') }
    $other.Stop()

    Write-Host 'Another account'
    # One that every Windows has, and that has no rights on the folders yet.
    sc.exe config LetsDate obj= 'NT AUTHORITY\LocalService' | Out-Null
    Assert-That 'installs again' { Invoke-Service install }
    Assert-That 'the service keeps the account' { (Get-ServiceInfo).StartName -eq 'NT AUTHORITY\LocalService' }
    Assert-That 'the server is ready' { Test-Answer $port }

    Write-Host 'The removal'
    # From the program folder, as somebody does who has not kept the other one.
    Assert-That 'removes the service' { Invoke-Service remove $program }
    Assert-That 'the service is gone' { -not (Get-Service LetsDate -ErrorAction Ignore) }
    Assert-That 'the program is gone' { -not (Test-Path "$program\LetsDate.exe") }
    Assert-That 'the settings are still there' { Test-Path $settings }
    Assert-That 'the data is still there' { (Test-Path "$data\marker") -and (Test-Path "$data\letsdate.db") }
    Assert-That 'a second removal does no harm' { Invoke-Service remove }
    Assert-That 'installs again, with the settings and the data from before' { Invoke-Service install }
    Assert-That 'the server is ready' { Test-Answer $port }
}
finally {
    if ($script:failures) {
        Write-Host "`nThe last output of service.ps1:"
        Show-Output
        Write-Host 'The end of the log:'
        Get-Content "$data\logs\*.log" -Tail 30 -ErrorAction Ignore | ForEach-Object { Write-Host "        $_" }
    }
    Invoke-Service remove | Out-Null
    Remove-Item -LiteralPath $program, $data, $work -Recurse -Force -ErrorAction Ignore
}

if ($script:failures) { Write-Host "`n$($script:failures) checks FAILED."; exit 1 }
Write-Host "`nEverything is right."
exit 0
