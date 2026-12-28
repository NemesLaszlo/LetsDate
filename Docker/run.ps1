<#
.SYNOPSIS
Builds LetsDate and starts it in a container. For an update, run "git pull" and
"git submodule update --init" first, then this again; the data stays.

.DESCRIPTION
  ./run.ps1           LetsDate, for real use         compose.yaml
  ./run.ps1 demo      a demo with invented people    compose.demo.yaml

Needs Docker with Compose 2.24.4 or newer, and nothing else. The first time takes some minutes, because Docker downloads its images and the
packages. run.sh does the same for Bash.

If Windows does not allow scripts: powershell -ExecutionPolicy Bypass -File run.ps1
#>
param(
    [ValidateSet('', 'demo')]
    [string] $What = ''
)
$ErrorActionPreference = 'Stop'

function Stop-WithMessage([string[]] $Lines) {
    Write-Host ''
    $Lines | ForEach-Object { Write-Host $_ -ForegroundColor Red }
    exit 1
}

# The files are named with their full path, so it does not matter in which folder the script was started.
$file = Join-Path $PSScriptRoot $(if ($What -eq 'demo') { 'compose.demo.yaml' } else { 'compose.yaml' })

# 1. Is everything there?
if (-not (Get-Command docker -ErrorAction Ignore)) {
    Stop-WithMessage 'Docker with Compose is not installed. See https://docs.docker.com/get-started/get-docker/'
}
docker info --format '{{.ServerVersion}}' | Out-Null
if ($LASTEXITCODE -ne 0) { Stop-WithMessage 'Docker does not answer. Start Docker, and check that you may use it: docker info' }
foreach ($library in 'CommonLibraries', 'Cloud.File.Storage.Manager') {
    if (-not (Get-ChildItem "$PSScriptRoot/../Backend/submodules/$library" -ErrorAction Ignore)) {
        Stop-WithMessage "Backend/submodules/$library is empty. Run this in the folder of LetsDate, then start again:", '  git submodule update --init'
    }
}

# 2. The image.
Write-Host 'Building the image ...'
docker compose --file $file build
if ($LASTEXITCODE -ne 0) { Stop-WithMessage 'The image was not built. The reason is above. Nothing was started or changed.' }

# 3. The container. "--wait" comes back when the application answers.
Write-Host 'Starting LetsDate ...'
docker compose --file $file up --detach --wait --wait-timeout 300
if ($LASTEXITCODE -ne 0) {
    docker compose --file $file logs --no-log-prefix --tail 20
    Stop-WithMessage 'LetsDate does not answer. The end of its log is above. Docker starts it again and again until this command:',
        "  docker compose --file `"$file`" down"
}

# 4. Where it is.
$address = docker compose --file $file port app 8080
Write-Host @"

LetsDate runs on http://localhost:$($address.Split(':')[-1])
Open it now and create the administrator: the first visitor can do that, whoever it is.

  Log:   docker compose --file "$file" logs --follow
  Stop:  docker compose --file "$file" down      the data stays
"@
