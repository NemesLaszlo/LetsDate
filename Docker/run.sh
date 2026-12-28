#!/usr/bin/env bash
# Builds LetsDate and starts it in a container. For an update, run "git pull" and
# "git submodule update --init" first, then this again; the data stays.
#
#   bash run.sh           LetsDate, for real use         compose.yaml
#   bash run.sh demo      a demo with invented people    compose.demo.yaml
#
# Needs Docker with Compose 2.24.4 or newer, and nothing else. The first time takes some minutes, because Docker downloads its images and the
# packages. run.ps1 does the same for PowerShell.
set -euo pipefail

fail() {
  printf '\n' >&2
  printf '%s\n' "$@" >&2
  exit 1
}

case "${1:-}" in
  "") file=compose.yaml ;;
  demo) file=compose.demo.yaml ;;
  *) fail "Usage: bash run.sh [demo]" ;;
esac

# From here on in the folder of this script, wherever it was started.
cd "$(dirname "${BASH_SOURCE[0]}")"
compose=(docker compose --file "$file")

# 1. Is everything there?
docker compose version >/dev/null 2>&1 || fail "Docker with Compose is not installed. See https://docs.docker.com/get-started/get-docker/"
docker info >/dev/null 2>&1 || fail "Docker does not answer. Start Docker, and check that you may use it: docker info"
for library in CommonLibraries Cloud.File.Storage.Manager; do
  [ -n "$(ls "../Backend/submodules/$library" 2>/dev/null)" ] ||
    fail "Backend/submodules/$library is empty. Run this in the folder of LetsDate, then start again:" "  git submodule update --init"
done

# 2. The image.
echo "Building the image ..."
"${compose[@]}" build || fail "The image was not built. The reason is above. Nothing was started or changed."

# 3. The container. "--wait" comes back when the application answers.
echo "Starting LetsDate ..."
if ! "${compose[@]}" up --detach --wait --wait-timeout 300; then
  "${compose[@]}" logs --no-log-prefix --tail 20 >&2
  fail "LetsDate does not answer. The end of its log is above. Docker starts it again and again until this command:" \
    "  docker compose --file \"$PWD/$file\" down"
fi

# 4. Where it is.
address="$("${compose[@]}" port app 8080)"
cat <<TEXT

LetsDate runs on http://localhost:${address##*:}
Open it now and create the administrator: the first visitor can do that, whoever it is.

  Log:   docker compose --file "$PWD/$file" logs --follow
  Stop:  docker compose --file "$PWD/$file" down      the data stays
TEXT
