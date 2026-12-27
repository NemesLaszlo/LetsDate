#!/usr/bin/env bash
# Tests service.sh and letsdate.service: installs LetsDate as a real service, updates it, breaks it, and removes it with everything it had.
#
#   bash publish.sh linux-x64
#   sudo bash test.sh publish/linux-x64
#
# For a virtual machine, a runner of GitHub or another computer that you can throw away. It needs systemd, curl, the ASP.NET Core Runtime 10
# and the free port 5100. Where LetsDate is installed already it does nothing, because at the end it deletes the settings and the data.
#
# Exit code 0: everything is right. 1: something is wrong, marked with FAILED. test.ps1 does the same for Windows.
set -uo pipefail # without -e: after a failure the other checks still run

program=/opt/letsdate
settings=$program/appsettings.json
data=/var/lib/letsdate
port=5199 # the port that the test writes into the settings

[ "$(id -u)" -eq 0 ] || { echo "Only root can do this: sudo bash test.sh $*" >&2; exit 1; }
[ -f "${1:-}/service.sh" ] || { echo "Usage: sudo bash test.sh <the folder that publish.sh made>" >&2; exit 1; }
for path in $program $data /etc/systemd/system/letsdate.service; do
  [ ! -e "$path" ] || { echo "$path exists. This test deletes LetsDate and its data, so it does not run here." >&2; exit 1; }
done

work="$(mktemp -d)"
package="$work/a folder with spaces"
cp -R "$1" "$package"
failures=0

# Runs a command and says whether it did what the first argument says.
expect() {
  local what="$1"
  shift
  if "$@" >"$work/last" 2>&1; then
    echo "ok      $what"
  else
    echo "FAILED  $what"
    sed 's/^/        /' "$work/last" | tail -n 15
    failures=$((failures + 1))
  fi
}
# The same for a command that has to fail.
refuse() {
  local what="$1"
  shift
  expect "$what" fails "$@"
}
fails() { ! "$@"; }
service() { bash "$package/service.sh" "$1" >"$work/output" 2>&1 || { cat "$work/output"; return 1; }; }
answers() { curl --silent --fail --max-time 5 --output /dev/null "http://localhost:$1"; }
property() { systemctl show letsdate --property "$1" --value; }
is() { [ "$1" = "$2" ] || { echo "It is \"$1\" and not \"$2\"."; return 1; }; }
as_service() { runuser -u letsdate -- "$@"; }
answers_within() {
  for _ in $(seq "$2"); do
    if answers "$1"; then return 0; fi
    sleep 1
  done
  return 1
}

clean_up() {
  systemctl stop letsdate 2>/dev/null
  rm -rf /etc/systemd/system/letsdate.service "$program" "$data" "$work"
  systemctl daemon-reload
  if id letsdate >/dev/null 2>&1; then userdel letsdate; fi
}
trap clean_up EXIT

echo "The first installation"
expect "installs, from a path with spaces" service install
# Without a service the other checks say nothing, and there is no process that the test could end.
[ $failures -eq 0 ] || exit 1
expect "the server is ready" answers 5100/health/ready
expect "the pages are there" answers 5100/
expect "the process belongs to the user of the service" is "$(ps -o user= -p "$(property MainPID)")" letsdate
expect "it starts together with the computer" systemctl is-enabled letsdate
expect "the database is in the data folder" test -f $data/letsdate.db
refuse "the service cannot change its program" as_service touch $program/LetsDate.dll
refuse "the service cannot change its settings" as_service test -w $settings
expect "the service can read its settings" as_service test -r $settings
refuse "every folder except the data is read-only for it, even with the rights of root" nsenter --mount --target "$(property MainPID)" touch $program/new
expect "the data folder is not" nsenter --mount --target "$(property MainPID)" touch $data/new
refuse "nobody else can read the settings" runuser -u nobody -- cat $settings
refuse "nobody else can read the data" runuser -u nobody -- ls $data

echo "An update"
# What an administrator changed, a setting that the version before did not have, and a file that the new version no longer has. The log level
# shows in the log how the application stops.
sed -i -e "s|http://localhost:5100|http://localhost:$port|" -e '/^    "Port": 587,$/d' \
  -e 's|"Microsoft": "Warning"|"Microsoft": "Information"|' $settings
touch $program/old.dll $program/own-certificate.pfx $data/marker
echo ./old.dll >>$program/package-files.txt
expect "installs over the version that runs" service install
expect "it answers on the port of the changed settings" answers $port/health/ready
expect "the new setting is in the file" grep -q '"Port": 587' $settings
expect "there is a copy of the settings from before" bash -c "ls $settings.backup.*"
refuse "nobody else can read that copy" runuser -u nobody -- bash -c "cat $settings.backup.*"
refuse "the old file is gone" test -e $program/old.dll
expect "a file that somebody put there is still there" test -e $program/own-certificate.pfx
expect "the data is still there" test -e $data/marker

echo "A crash and a stop"
kill -KILL "$(property MainPID)"
expect "it is back after a crash" answers_within $port 40
expect "it stops" systemctl stop letsdate
expect "the stop was clean" is "$(property Result) $(property ExecMainStatus)" "success 0"
expect "the log says that it stopped" bash -c "journalctl --sync; journalctl -u letsdate -o cat | grep 'shutting down'"
refuse "it does not answer any more" answers $port/health/live

echo "A wrong setting"
sed -i 's|"Type": "Sqlite"|"Type": "Nonsense"|' $settings
refuse "the installation says no" service install
expect "it names the setting" grep -q "DatabaseSettings:Type" "$work/output"
expect "nobody else can read the settings now" is "$(stat -c '%U:%G %a' $program) $(stat -c '%U:%G %a' $settings)" "root:letsdate 750 root:letsdate 640"
refuse "the service does not start with it" systemctl start letsdate
systemctl stop letsdate
expect "the log names the setting too" bash -c "journalctl --sync; journalctl -u letsdate -o cat | grep 'DatabaseSettings:Type'"
sed -i 's|"Type": "Nonsense"|"Type": "Sqlite"|' $settings
expect "it runs again after the correction" service install

echo "The removal"
expect "removes the service" bash $program/service.sh remove # as somebody does who has not kept the folder
refuse "the service is gone" systemctl cat letsdate
refuse "the program is gone" test -e $program/LetsDate
expect "the settings are still there" test -f $settings
expect "the data is still there" test -e $data/marker -a -f $data/letsdate.db
expect "a second removal does no harm" service remove
# As after a backup that root copied back.
chown -R root:root $data
expect "installs again, with the settings and the data from before" service install
expect "the server is ready" answers $port/health/ready
expect "the data belongs to the service again" is "$(stat -c %U $data/letsdate.db)" letsdate

echo
if [ $failures -gt 0 ]; then
  echo "$failures checks FAILED. The end of the log:"
  journalctl -u letsdate -n 30 -o cat --no-pager
  exit 1
fi
echo "Everything is right."
