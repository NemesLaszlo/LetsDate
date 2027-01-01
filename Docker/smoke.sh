#!/usr/bin/env bash
# Checks the two servers of compose.cluster.yaml. Start them first, as that file says, then in this folder:
#   bash smoke.sh
# It takes about half a minute, stops server 1 for a moment and starts it again. The data stays as it is.
set -uo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")"

compose=(docker compose --file compose.cluster.yaml)
site=http://localhost:5110
failed=0

# check <what it proves> <expected> <found>
check() {
  if [ "$2" = "$3" ]; then
    echo "ok      $1"
  else
    echo "WRONG   $1: expected '$2', found '$3'"
    failed=$((failed + 1))
  fi
}

# The status that an address answers with, 000 when nobody answers.
status() { curl --silent --output /dev/null --max-time 5 --write-out '%{http_code}' "$@"; }

# The sticky cookie that a browser gets which has none yet, as name=value. The value stands for a server.
cookie() { curl --silent --output /dev/null --cookie-jar - "$site/api/app" | awk '$6 == "letsdate-server" { print $6 "=" $7 }'; }

# ask <times> <address> [cookie]: requests with an address of their own, so that the log of the proxy can say which servers answered them.
ask() {
  local mark="$2?check=$RANDOM$RANDOM"
  for _ in $(seq "$1"); do status --header "Cookie: ${3:-}" "$site$mark" >/dev/null; done
  sleep 1
  "${compose[@]}" logs --no-log-prefix proxy | grep -F "$mark" | grep -o 'server-[12]' | sort -u | paste -sd ' ' -
}

echo "Each server"
for port in 5111 5112; do
  check "port $port is ready" 200 "$(status "http://localhost:$port/health/ready")"
  check "with the database, Redis and the file store" 3 \
    "$(curl --silent "http://localhost:$port/health/ready" | grep -o '"[a-z]*":"Healthy"' | grep -vc '"status"')"
done

echo "Through the proxy"
check "the sign-in page" 200 "$(status "$site/sign-in")"
check "both servers answer" "server-1 server-2" "$(ask 10 /api/app)"
first=$(cookie)
second=$(cookie)
check "two new browsers get different servers" yes "$([ -n "$first" ] && [ -n "$second" ] && [ "$first" != "$second" ] && echo yes || echo no)"
one=$(ask 10 /api/app "$first")
other=$(ask 10 /api/app "$second")
check "a browser with the cookie stays on one" "server-1 server-2" "$(printf '%s\n' "$one" "$other" | sort | paste -sd ' ' -)"

echo "Server 1 stops"
"${compose[@]}" stop server-1 >/dev/null 2>&1
# The proxy asks every 2 seconds who is ready.
sleep 4
on_first=$first
[ "$one" = server-1 ] || on_first=$second
check "its browser gets the other one" server-2 "$(ask 10 /api/app "$on_first")"
check "and an answer" 200 "$(status --header "Cookie: $on_first" "$site/api/app")"
"${compose[@]}" up --detach --no-build --wait server-1 >/dev/null 2>&1
sleep 4
check "after its start, both answer again" "server-1 server-2" "$(ask 10 /api/app)"

if [ "$failed" -gt 0 ]; then
  echo "$failed checks failed. The log: docker compose --file compose.cluster.yaml logs"
  exit 1
fi
echo "All checks passed."
