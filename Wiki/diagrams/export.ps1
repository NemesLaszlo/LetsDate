<#
.SYNOPSIS
Turns every .drawio file of this folder into a .png with the same name.

.DESCRIPTION
Needs the draw.io desktop program (https://www.drawio.com). The script looks for it in the usual places; -DrawIo names another one.
Only the pictures change, never a .drawio file. A picture is replaced only when the new one was written.
export.sh does the same for Linux, macOS and Git Bash.

.PARAMETER DrawIo
The path of draw.io.exe.

.EXAMPLE
./export.ps1

.EXAMPLE
./export.ps1 -DrawIo "D:\Tools\draw.io\draw.io.exe"
#>
param([string]$DrawIo)

$ErrorActionPreference = 'Stop'

# Twice the size of the drawing, so the text stays sharp on a screen with a high resolution
$scale = 2
# White space around the drawing. Without it the lines touch the edge on GitHub's dark background
$border = 24

if ($DrawIo) {
    if (-not (Test-Path -LiteralPath $DrawIo -PathType Leaf)) { throw "There is no draw.io at $DrawIo" }
}
else {
    $DrawIo = @(
        "$env:LOCALAPPDATA\Programs\draw.io\draw.io.exe"
        "$env:ProgramFiles\draw.io\draw.io.exe"
        "${env:ProgramFiles(x86)}\draw.io\draw.io.exe"
    ) | Where-Object { Test-Path -LiteralPath $_ -PathType Leaf } | Select-Object -First 1
    if (-not $DrawIo) { throw 'draw.io was not found. Install it, or name it with -DrawIo <path of draw.io.exe>' }
}

$work = Join-Path ([IO.Path]::GetTempPath()) "drawio-export-$([guid]::NewGuid().ToString('N'))"
New-Item -ItemType Directory -Path $work | Out-Null
try {
    foreach ($source in Get-ChildItem -LiteralPath $PSScriptRoot -Filter *.drawio | Sort-Object Name) {
        $picture = "$($source.BaseName).png"
        $new = Join-Path $work $picture
        # The pipe makes PowerShell wait: draw.io is a program with a window, and without the pipe the script would run ahead of it
        & $DrawIo --export --format png --scale $scale --border $border --output $new $source.FullName | Out-Null
        # draw.io can end without an error and without a picture, so the file is what counts
        if (-not (Test-Path -LiteralPath $new) -or (Get-Item -LiteralPath $new).Length -eq 0) { throw "draw.io wrote no picture for $($source.Name)" }
        Move-Item -LiteralPath $new -Destination (Join-Path $PSScriptRoot $picture) -Force
        Write-Host $picture
    }
}
finally {
    Remove-Item -LiteralPath $work -Recurse -Force
}
