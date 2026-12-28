# Install on Linux

LetsDate runs on Linux as a service of systemd, the part of most Linux systems that starts and watches programs. It starts with the computer and again
after a crash. A script does the installation. You build LetsDate first, on the server or on another computer.

Not sure whether this is the right way? See [Which way to take](Install.md#which-way-to-take).

- [Before you start](#before-you-start)
- [Install it](#install-it)
- [Change a setting](#change-a-setting)
- [HTTPS and the proxy](#https-and-the-proxy)
- [Update, backup and restore](#update-backup-and-restore)
- [Remove it](#remove-it)
- [When something goes wrong](#when-something-goes-wrong)
- [In detail](#in-detail)
- [Sources](#sources)

![What runs where on a Linux server, with the folders and the ports](diagrams/install-linux.png)

## Before you start

| Where | What |
|---|---|
| The computer that builds | Git, the [.NET SDK 10](https://learn.microsoft.com/dotnet/core/install/linux) and [Node.js](https://nodejs.org/en/download) 24.15 or newer |
| The server | the ASP.NET Core Runtime 10, systemd, and the right to use `sudo`, which runs a command as administrator |

It can be the same computer. The runtime comes from the packages of your system:

| System | Command |
|---|---|
| Ubuntu 24.04 and newer | `sudo apt-get update && sudo apt-get install -y aspnetcore-runtime-10.0` |
| Red Hat Enterprise Linux 8 to 10, CentOS Stream, Fedora | `sudo dnf install aspnetcore-runtime-10.0` |
| Debian, older Ubuntu and others | the same package, after a step that [Microsoft describes](https://learn.microsoft.com/dotnet/core/install/linux) |

If nobody can install it on the server, there is [a way without it](#without-net-on-the-server).

## Install it

1. **Get the source code** and build LetsDate:

   ```bash
   git clone --recurse-submodules https://github.com/NemesLaszlo/LetsDate.git
   cd LetsDate/Backend/package
   bash publish.sh linux-x64
   ```

   This takes some minutes. At the end it says where the result is:

   ```
   LetsDate for linux-x64 is in /home/anna/LetsDate/Backend/package/publish/linux-x64
   Copy this folder to the server and run there, in the folder:  sudo bash service.sh install
   ```

   For a server with an ARM processor, write `linux-arm64`. On Windows, `./publish.ps1 linux-x64` does the same.
2. **Copy the folder to the server**, unless you built it there:

   ```bash
   scp -r publish/linux-x64 anna@server.example.com:letsdate-new
   ```

3. **Install.** On the server:

   ```bash
   cd letsdate-new
   sudo bash service.sh install
   ```

   The script names each step, and at the end it says:

   ```
   LetsDate runs. With the settings it comes with, it answers only on this computer: http://localhost:5100
   Open it now and create the administrator: the first visitor can do that, whoever it is. If this server has no browser, run this on your own
   computer and open the same address there:  ssh -L 5100:localhost:5100 <user>@<this server>
   ```

4. **Create the administrator.** Most servers have no browser. This command, on your own computer, opens a way to the server that only you can use:

   ```bash
   ssh -L 5100:localhost:5100 anna@server.example.com
   ```

   While it runs, open `http://localhost:5100` on your own computer and fill in the form, see [First start](First-Start.md).
5. **Open it for others**, see [HTTPS and the proxy](#https-and-the-proxy).

You can run `install` as often as you like, also to finish what was interrupted.

## Change a setting

The settings are in `/opt/letsdate/appsettings.json`. The file explains each of them.

```bash
sudo nano /opt/letsdate/appsettings.json
sudo systemctl restart letsdate
```

`restart` comes back when LetsDate answers, and says when it failed. The log says why, see
[When it does not start](Install.md#when-it-does-not-start):

```bash
journalctl -u letsdate -n 20
```

There may be passwords in this file. Only root, the administrator of a Linux computer, can write it, and only root and the service can read it.

## HTTPS and the proxy

As shipped, only the server itself can open LetsDate. A web server on the same computer lets others in, with HTTPS. The settings for
[nginx](Proxies-and-Sticky-Sessions.md#nginx), [Traefik](Proxies-and-Sticky-Sessions.md#traefik) and [HAProxy](Proxies-and-Sticky-Sessions.md#haproxy)
are ready to copy.

It passes the requests on to `http://127.0.0.1:5100`. In `appsettings.json`, name it in the section `HttpSettings`:

```json
"PublicUrl": "https://letsdate.example.com",
"TrustedProxies": [ "127.0.0.1" ]
```

Restart LetsDate. In the firewall, open port 443 for the web server, and leave 5100 closed.

On Red Hat, its relatives and Fedora, SELinux forbids a web server to pass requests on until you allow it once:
`sudo setsebool -P httpd_can_network_connect on`.

## Update, backup and restore

Build the new version, copy the folder to the server and run `sudo bash service.sh install` there. Your settings and your data stay. Make a backup
first. [Upgrade and backup](Upgrade-and-Backup.md) has the commands.

## Remove it

```bash
sudo bash service.sh remove
```

It answers:

```
The service and the program are removed.
The settings in /opt/letsdate and the data in /var/lib/letsdate are still there. "install" would go on with them.
```

Below that it shows the command that deletes the two folders and the user as well. **This deletes the database and the pictures, and nothing brings
them back.**

## When something goes wrong

These sentences come from the scripts. The sentences of LetsDate itself are on [When it does not start](Install.md#when-it-does-not-start).

| What you see | What to do |
|---|---|
| `Only root can do this: sudo bash service.sh install` | write `sudo` in front |
| `This computer does not run systemd.` | take [Docker](Install-Docker.md), or start the program `LetsDate` in the folder by hand |
| `Backend/submodules/CommonLibraries is empty.` | run `git submodule update --init` in the folder `LetsDate` |
| `The pages were not built. The reason is above.` | often Node.js is too old. The line names the version that you have |
| `... is missing. Run service.sh in the folder publish/linux-x64 or publish/linux-arm64 that publish.sh made.` | you are in the folder of the source code. Go to the folder that you copied |
| `LetsDate cannot start, and is stopped now. The reason is above. Your data was not touched.` | a setting is wrong or .NET is missing. Correct it and run the same command again |
| `LetsDate did not start, and is stopped now. The end of its log is above.` | the reason is in these lines, often the database or the port |

## In detail

### What the script does

1. It makes the user `letsdate`, who has no password and no rights, and the data folder.
2. It stops the service, copies the program to `/opt/letsdate` and removes the files that only the old version had. A file that you put there
   yourself, such as a certificate, stays.
3. The first time, it writes the settings with the data folder. Later it adds the settings that are new, and keeps your values.
4. It checks the settings. If they are wrong, it stops here, before anything has changed the data.
5. It installs the service and starts it. The new version updates the database at its start, and the script waits until LetsDate answers.

### What the service may do

The user `letsdate` can read the program and the settings, and can write only into `/var/lib/letsdate`. All other folders are read-only for the
service, and it does not see the home folders. Nobody else can look into the data folder.

If you keep the data or the files somewhere else, the service needs the right to write there. This command opens a file for your own changes, which an
update leaves alone:

```bash
sudo systemctl edit letsdate
```

```ini
[Service]
ReadWritePaths=/mnt/letsdate
```

Give the folder to the user as well, and start again:

```bash
sudo chown letsdate:letsdate /mnt/letsdate
sudo systemctl restart letsdate
```

Do not change `/etc/systemd/system/letsdate.service` itself. Every update replaces it.

### Without .NET on the server

```bash
bash publish.sh linux-x64 --self-contained
```

The folder then has .NET in it. Security fixes for .NET arrive only when you build and install again, so take this way only when you have to. The
server still needs a few libraries, such as ICU for languages and OpenSSL for encryption. Microsoft
[lists them](https://learn.microsoft.com/dotnet/core/install/linux) for each system.

### Start, stop and log

| Command | What it does |
|---|---|
| `sudo systemctl stop letsdate` | stops it until the next start of the computer. It gets up to 30 seconds to finish its work |
| `sudo systemctl start letsdate` | starts it, and comes back when it answers |
| `systemctl status letsdate` | says whether it runs |
| `journalctl -u letsdate -f` | shows the log while it grows. Ctrl+C ends that |
| `journalctl -u letsdate --since today` | the log of today |

After a crash or a failed start, systemd tries again every 10 seconds and does not give up. The system decides how long it keeps the log.

## Sources

- Install .NET: [Ubuntu](https://learn.microsoft.com/dotnet/core/install/linux-ubuntu-install),
  [Debian](https://learn.microsoft.com/dotnet/core/install/linux-debian), [Red Hat](https://learn.microsoft.com/dotnet/core/install/linux-rhel),
  [Fedora](https://learn.microsoft.com/dotnet/core/install/linux-fedora)
