#!/usr/bin/env bash
# Turns every .drawio file of this folder into a .png with the same name.
#
#   ./export.sh                          looks for draw.io in the usual places
#   ./export.sh --drawio /path/to/drawio takes this one
#
# Needs the draw.io desktop program (https://www.drawio.com). On a Linux computer without a screen, run it with xvfb-run -a.
# Only the pictures change, never a .drawio file. A picture is replaced only when the new one was written.
# export.ps1 does the same for PowerShell.
set -euo pipefail

# Twice the size of the drawing, so the text stays sharp on a screen with a high resolution
scale=2
# White space around the drawing. Without it the lines touch the edge on GitHub's dark background
border=24

fail() { echo "$1" >&2; exit 1; }

find_drawio() {
  local place
  for place in drawio draw.io; do
    if command -v "$place"; then return; fi
  done
  for place in \
    "/Applications/draw.io.app/Contents/MacOS/draw.io" \
    "/opt/drawio/drawio" \
    "${LOCALAPPDATA:-}/Programs/draw.io/draw.io.exe" \
    "${PROGRAMFILES:-}/draw.io/draw.io.exe"; do
    if [ -f "$place" ]; then echo "$place"; return; fi
  done
}

case "${1:-}" in
  "") drawio=$(find_drawio) ;;
  --drawio) drawio=${2:-}; [ -f "$drawio" ] || fail "There is no draw.io at '$drawio'" ;;
  *) fail "Usage: $0 [--drawio <path>]" ;;
esac
[ -n "$drawio" ] || fail "draw.io was not found. Install it, or name it with --drawio <path>"

folder=$(cd "$(dirname "$0")" && pwd)
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

for source in "$folder"/*.drawio; do
  [ -f "$source" ] || fail "There is no .drawio file in $folder"
  picture="$(basename "$source" .drawio).png"
  "$drawio" --export --format png --scale "$scale" --border "$border" --output "$work/$picture" "$source" >"$work/log" 2>&1 || true
  # draw.io can end without an error and without a picture, so the file is what counts
  [ -s "$work/$picture" ] || { cat "$work/log" >&2; fail "draw.io wrote no picture for $(basename "$source")"; }
  mv -f "$work/$picture" "$folder/$picture"
  echo "$picture"
done
