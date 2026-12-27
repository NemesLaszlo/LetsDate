#!/usr/bin/env bash
# Installs LetsDate as a service on a Linux computer with systemd, updates it, and removes it.
#
#   sudo bash service.sh install    installs it, or updates it to the version in the folder of this script
#   sudo bash service.sh remove     removes the service and the program. The settings and the data stay
#
# It belongs into the folder that publish.sh made. For an update, copy the new folder to the server and run "install" there. You can run both
# commands as often as you like, also to finish what was interrupted.
#
#   /opt/letsdate                      the program. The service can read it but not change it
#   /opt/letsdate/appsettings.json     the settings, with an explanation of each. An update adds the new ones and keeps your values
#   /var/lib/letsdate                  the data: the database and the files of the members. This is what a backup needs
#
#   sudo systemctl restart letsdate    after a change of the settings
#   sudo systemctl stop letsdate       stops it until the next start of the computer
#   journalctl -u letsdate -f          shows the log, Ctrl+C ends that
#
# letsdate.service says how systemd runs it, and how to change that. service.ps1 does the same for Windows.
set -euo pipefail

here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
program=/opt/letsdate
settings="$program/appsettings.json"
data=/var/lib/letsdate
unit=/etc/systemd/system/letsdate.service
# The names of all files that an installation brought. An update and a removal delete these and no others: a certificate or a data folder that
# somebody put next to the program stays.
list="$program/package-files.txt"

fail() {
  printf '\n' >&2
  printf '%s\n' "$@" >&2
  exit 1
}

check() {
  [ "$(id -u)" -eq 0 ] || fail "Only root can do this: sudo bash service.sh $1"
  [ -d /run/systemd/system ] || fail "This computer does not run systemd. LetsDate also runs without it: start $here/LetsDate"
}

stop_service() {
  if [ -f "$unit" ]; then systemctl stop letsdate; fi
}

remove_program() {
  if [ -f "$list" ]; then
    (cd "$program" && xargs -d '\n' rm -f -- <"$list")
    find "$program" -mindepth 1 -type d -empty -delete
  fi
}

install_service() {
  # 1. Is everything there? The page is missing after a "dotnet publish" by hand, and the application would run without its pages.
  for file in LetsDate appsettings.json appsettings.template.json letsdate.service wwwroot/Frontend/index.html; do
    [ -f "$here/$file" ] || fail "$here/$file is missing. Run service.sh in the folder publish/linux-x64 or publish/linux-arm64 that publish.sh made."
  done

  # 2. The user of the service, and the data folder. A folder that is there already stays as it is.
  id letsdate >/dev/null 2>&1 ||
    useradd --system --user-group --home-dir "$data" --no-create-home --shell /usr/sbin/nologin letsdate
  [ -d "$data" ] || install -d -o letsdate -g letsdate -m 0750 "$data"

  # 3. The program. Everything in its folder belongs to root, and nobody but root and the service can look into it, because there may be
  # passwords in the settings and in the copies that an update makes of them.
  echo "Installing LetsDate in $program ..."
  stop_service
  umask 022
  install -d -o root -g letsdate -m 0750 "$program"
  if [ "$here" != "$program" ]; then
    remove_program
    # Not the settings, and not what the application wrote if somebody tried it out in this folder.
    (cd "$here" && find . -type f ! -path './appsettings.json*' ! -path './data/*' ! -path ./package-files.txt) >"$list"
    (cd "$here" && xargs -d '\n' cp --parents --no-preserve=mode,ownership -t "$program" -- <"$list")
  fi
  chmod 0755 "$program/LetsDate"

  # 4. The settings. Only the first time; from then on they are yours. If you filled in the file in this folder before, it is taken with that.
  if [ ! -f "$settings" ]; then
    sed "s|^  \"DataFolder\": \"data\",|  \"DataFolder\": \"$data\",|" "$here/appsettings.json" >"$settings"
  fi

  # 5. New settings of this version go into the file, and wrong ones are found. The application does both at every start, but as a service it
  # may not write the file. So it gets that right for this moment, and a command that starts it without opening the database: "script" only
  # writes SQL, which nobody needs here. It runs as the user of the service, so it also finds out whether that user can start it.
  echo "Checking the settings ..."
  output="$(mktemp)"
  trap 'rm -f "$output"; protect_settings' EXIT
  chown root:letsdate "$settings"
  chmod 0660 "$settings"
  chmod 0770 "$program"
  if ! (cd "$data" && runuser -u letsdate -- "$program/LetsDate" database migrations script >"$output" 2>&1); then
    tail -n 20 "$output" >&2
    fail "LetsDate cannot start, and is stopped now. The reason is above. Your data was not touched." \
      "The settings are in $settings. Correct them and run the same command again." \
      "If .NET is missing: https://learn.microsoft.com/dotnet/core/install/linux tells how to install the ASP.NET Core Runtime 10."
  fi
  protect_settings

  # 6. The service. "start" comes back when the application answers.
  echo "Starting LetsDate. If it has to update a large database, this takes a while ..."
  install -m 0644 "$program/letsdate.service" "$unit"
  systemctl daemon-reload
  systemctl enable --quiet letsdate
  if ! systemctl start letsdate; then
    systemctl stop letsdate
    journalctl -u letsdate -n 20 -o cat --no-pager >&2
    fail "LetsDate did not start, and is stopped now. The end of its log is above. Correct the reason and run the same command again."
  fi

  # 7. Where it is.
  cat <<TEXT

LetsDate runs. With the settings it comes with, it answers only on this computer: http://localhost:5100
Open it now and create the administrator: the first visitor can do that, whoever it is. If this server has no browser, run this on your own
computer and open the same address there:  ssh -L 5100:localhost:5100 <user>@<this server>

  Settings:  $settings      another port: HttpSettings, Urls
  Restart:   sudo systemctl restart letsdate      after a change of the settings
  Log:       journalctl -u letsdate -f
  Data:      $data      this is what a backup needs

For other computers, put a web server with HTTPS on this one, such as nginx, that passes the requests on to that address.
TEXT
}

# Only root can write the settings and the copies of them, and the service can read them.
protect_settings() {
  chmod 0750 "$program"
  chown root:letsdate "$program"/appsettings.json*
  chmod 0640 "$program"/appsettings.json*
}

remove_service() {
  stop_service
  if [ -f "$unit" ]; then
    systemctl disable --quiet letsdate
    rm "$unit"
    systemctl daemon-reload
  fi
  remove_program
  rm -f "$list"

  echo "The service and the program are removed."
  if [ -e "$program" ] || [ -e "$data" ]; then
    cat <<TEXT
The settings in $program and the data in $data are still there. "install" would go on with them.

WARNING: This deletes the settings, the database and the files of the members, and nothing brings them back:
  sudo rm -r $program $data && sudo userdel letsdate
TEXT
  fi
}

case "${1:-}" in
  install)
    check install
    install_service
    ;;
  remove)
    check remove
    remove_service
    ;;
  *) fail "Usage: sudo bash service.sh install|remove" ;;
esac
