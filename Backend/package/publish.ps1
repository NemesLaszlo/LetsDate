<#
.SYNOPSIS
Builds LetsDate, the server and its pages, into one folder that runs without a container. service.ps1 (Windows) or service.sh (Linux) in
that folder then installs it as a service, which starts together with the computer.

.DESCRIPTION
  ./publish.ps1                            for a Windows computer like this one
  ./publish.ps1 linux-x64                  for another one: win-x64, win-arm64, linux-x64 or linux-arm64
  ./publish.ps1 win-x64 -SelfContained     with .NET in the folder, for a server on which nobody can install it

The result is in publish/<system> next to this script. The server needs the ASP.NET Core Runtime 10 and no other tool. With -SelfContained it
does not even need that, but then fixes for .NET only arrive when you build and install again.

For an update, run "git pull" and "git submodule update --init" first, then this again. Without the second command, the build takes the
libraries of the old version.

This computer needs the .NET SDK 10 and Node.js 24.15 or newer. publish.sh does the same for Bash.

If Windows does not allow scripts: powershell -ExecutionPolicy Bypass -File publish.ps1
#>
param(
    [ValidateSet('', 'win-x64', 'win-arm64', 'linux-x64', 'linux-arm64')]
    [string] $System = '',
    [switch] $SelfContained
)
$ErrorActionPreference = 'Stop'

function Stop-WithMessage([string[]] $Lines) {
    Write-Host ''
    $Lines | ForEach-Object { Write-Host $_ -ForegroundColor Red }
    exit 1
}

# 1. For which system?
if (-not $System) { $System = if ($env:PROCESSOR_ARCHITECTURE -eq 'ARM64') { 'win-arm64' } else { 'win-x64' } }
$runtime = if ($SelfContained) { '--self-contained' } else { '--no-self-contained' }
$backend = Split-Path $PSScriptRoot
$frontend = Join-Path (Split-Path $backend) 'Frontend'
$result = Join-Path $PSScriptRoot "publish\$System"

# 2. Is everything there?
if (-not (Get-Command dotnet -ErrorAction Ignore)) {
    Stop-WithMessage 'The .NET SDK 10 is missing. See https://dotnet.microsoft.com/download/dotnet/10.0'
}
if (-not (Get-Command npm -ErrorAction Ignore)) { Stop-WithMessage 'Node.js is missing. See https://nodejs.org/en/download' }
foreach ($library in 'CommonLibraries', 'Cloud.File.Storage.Manager') {
    if (-not (Get-ChildItem -LiteralPath "$backend/submodules/$library" -ErrorAction Ignore)) {
        Stop-WithMessage "Backend/submodules/$library is empty. Run this in the folder of LetsDate, then start again:", '  git submodule update --init'
    }
}

Push-Location -LiteralPath $frontend
try {
    # 3. The pages, with the packages exactly as the lock file names them.
    Write-Host 'Building the pages ...'
    npm ci --no-audit --no-fund
    if ($LASTEXITCODE -eq 0) { npm run build }
    if ($LASTEXITCODE -ne 0) {
        Stop-WithMessage "The pages were not built. The reason is above. They need Node.js 24.15 or newer, and this is $(node --version)."
    }

    # 4. The server. In its folder, where global.json says which .NET SDK is needed. The old result goes first, otherwise files that a new
    # version no longer has would stay in the folder.
    Write-Host 'Building the server ...'
    Set-Location -LiteralPath $backend
    if (Test-Path -LiteralPath $result) { Remove-Item -LiteralPath $result -Recurse -Force }
    dotnet publish LetsDate --configuration Release --runtime $System $runtime --output $result
    if ($LASTEXITCODE -ne 0) { Stop-WithMessage 'The server was not built. The reason is above.' }
}
finally {
    Pop-Location # back to where you were, also after an error
}

# 5. The pages go where the server looks for them, and the scripts for the service next to the program.
New-Item -ItemType Directory -Force "$result/wwwroot" | Out-Null
Copy-Item -LiteralPath "$frontend/dist/lets-date/browser" "$result/wwwroot/Frontend" -Recurse
$scripts = if ($System -like 'win-*') { 'service.ps1' } else { 'service.sh', 'letsdate.service' }
$scripts | ForEach-Object { Copy-Item -LiteralPath "$PSScriptRoot/$_" $result }

# 6. What comes next.
Write-Host "`nLetsDate for $System is in $result"
if ($System -like 'win-*') {
    Write-Host 'Copy this folder to the server and run there, in a PowerShell that was started as administrator:  ./service.ps1 install'
}
else {
    Write-Host 'Copy this folder to the server and run there, in the folder:  sudo bash service.sh install'
}
