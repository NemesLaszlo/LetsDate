#!/usr/bin/env bash
# Builds LetsDate, the server and its pages, into one folder that runs without a container. service.sh (Linux) or service.ps1 (Windows) in
# that folder then installs it as a service, which starts together with the computer.
#
#   bash publish.sh                               for a computer like this one
#   bash publish.sh linux-x64                     for another one: linux-x64, linux-arm64, win-x64 or win-arm64
#   bash publish.sh linux-x64 --self-contained    with .NET in the folder, for a server on which nobody can install it
#
# The result is in publish/<system> next to this script. The server needs the ASP.NET Core Runtime 10 and no other tool. With
# --self-contained it does not even need that, but then fixes for .NET only arrive when you build and install again.
#
# For an update, run "git pull" and "git submodule update --init" first, then this again. Without the second command, the build takes the
# libraries of the old version.
#
# This computer needs the .NET SDK 10 and Node.js 24.15 or newer. publish.ps1 does the same for PowerShell.
set -euo pipefail

fail() {
  printf '\n' >&2
  printf '%s\n' "$@" >&2
  exit 1
}

# 1. For which system?
system="${1:-}"
if [ -z "$system" ]; then
  case "$(uname -s)" in
    Linux) system=linux ;;
    MINGW* | MSYS*) system=win ;; # Git Bash on Windows
    *) fail "Name the system of the server: linux-x64, linux-arm64, win-x64 or win-arm64" ;;
  esac
  case "$(uname -m)" in
    aarch64 | arm64) system="$system-arm64" ;;
    *) system="$system-x64" ;;
  esac
fi
case "$system" in
  linux-x64 | linux-arm64 | win-x64 | win-arm64) ;;
  *) fail "Usage: bash publish.sh [linux-x64|linux-arm64|win-x64|win-arm64] [--self-contained]" ;;
esac
case "${2:-}" in
  "") runtime=--no-self-contained ;;
  --self-contained) runtime=--self-contained ;;
  *) fail "Unknown option: $2. There is only --self-contained" ;;
esac

# From here on in the folder Backend, wherever the script was started. Its global.json says which .NET SDK is needed.
cd "$(dirname "${BASH_SOURCE[0]}")/.."
result="package/publish/$system"

# 2. Is everything there?
dotnet --version >/dev/null 2>&1 || fail "The .NET SDK 10 is missing. See https://dotnet.microsoft.com/download/dotnet/10.0"
npm --version >/dev/null 2>&1 || fail "Node.js is missing. See https://nodejs.org/en/download"
for library in CommonLibraries Cloud.File.Storage.Manager; do
  [ -n "$(ls "submodules/$library" 2>/dev/null)" ] ||
    fail "Backend/submodules/$library is empty. Run this in the folder of LetsDate, then start again:" "  git submodule update --init"
done

# 3. The pages, with the packages exactly as the lock file names them.
echo "Building the pages ..."
(cd ../Frontend && npm ci --no-audit --no-fund && npm run build) ||
  fail "The pages were not built. The reason is above. They need Node.js 24.15 or newer, and this is $(node --version)."

# 4. The server. The old result goes first, otherwise files that a new version no longer has would stay in the folder.
echo "Building the server ..."
rm -rf "$result"
dotnet publish LetsDate --configuration Release --runtime "$system" "$runtime" --output "$result" ||
  fail "The server was not built. The reason is above."

# 5. The pages go where the server looks for them, and the scripts for the service next to the program.
mkdir -p "$result/wwwroot"
cp -R ../Frontend/dist/lets-date/browser "$result/wwwroot/Frontend"
case "$system" in
  linux-*) cp package/service.sh package/letsdate.service "$result" ;;
  win-*) cp package/service.ps1 "$result" ;;
esac

# 6. What comes next.
printf '\nLetsDate for %s is in %s\n' "$system" "$PWD/$result"
case "$system" in
  linux-*) echo "Copy this folder to the server and run there, in the folder:  sudo bash service.sh install" ;;
  win-*) echo "Copy this folder to the server and run there, in a PowerShell that was started as administrator:  ./service.ps1 install" ;;
esac
