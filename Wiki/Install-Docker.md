# Install with Docker

Docker runs LetsDate in a container, shut off from the rest of the computer. It is the shortest way: Docker also builds the program, so you install
nothing else. It works on Linux, Windows and macOS.

Not sure whether this is the right way? See [Which way to take](Install.md#which-way-to-take).

- [Before you start](#before-you-start)
- [Look around first: the demo](#look-around-first-the-demo)
- [Install it](#install-it)
- [Change a setting](#change-a-setting)
- [HTTPS and the proxy](#https-and-the-proxy)
- [Update, backup and restore](#update-backup-and-restore)
- [Remove it](#remove-it)
- [When something goes wrong](#when-something-goes-wrong)
- [In detail](#in-detail)
- [Sources](#sources)

![What runs where with Docker, with the volume, the settings file and the ports](diagrams/install-docker.png)

## Before you start

You need Git and Docker with Compose 2.24.4 or newer. Compose is the part of Docker that reads from a file what to start. On Windows and macOS,
[Docker Desktop](https://docs.docker.com/get-started/get-docker/) brings both. On a Linux server, install Docker Engine and its Compose plugin. This
shows the version:

```bash
docker compose version
```

Get the source code and go to the folder `Docker`. All commands on this page are for this folder:

```bash
git clone --recurse-submodules https://github.com/NemesLaszlo/LetsDate.git
cd LetsDate/Docker
```

## Look around first: the demo

The demo is LetsDate with invented people. It has a volume of its own and never touches a real installation:

| | Command |
|---|---|
| Linux, macOS | `bash run.sh demo` |
| Windows, in PowerShell | `./run.ps1 demo` |

It runs on `http://localhost:5101`. The people of the demo do not count as administrators, so the first page is the form for the administrator here
too. This removes the demo with everything in it:

```bash
docker compose --file compose.demo.yaml down --volumes
```

## Install it

1. **Build and start it:**

   | | Command |
   |---|---|
   | Linux, macOS | `bash run.sh` |
   | Windows, in PowerShell | `./run.ps1` |

   The first time takes some minutes, because Docker downloads what it needs. At the end it says:

   ```
   LetsDate runs on http://localhost:5100
   Open it now and create the administrator: the first visitor can do that, whoever it is.
   ```

   If Windows does not allow scripts, use `powershell -ExecutionPolicy Bypass -File run.ps1`.
2. **Create the administrator.** Open `http://localhost:5100` and fill in the form, see [First start](First-Start.md). If the computer is a server
   without a browser, run this on your own computer, and open the same address there while it runs:

   ```bash
   ssh -L 5100:localhost:5100 anna@server.example.com
   ```

3. **Open it for others**, see [HTTPS and the proxy](#https-and-the-proxy).

LetsDate starts again after a crash and with the computer, as soon as Docker runs. Docker Desktop starts when somebody signs in, so a server should
have Docker Engine on Linux.

## Change a setting

LetsDate needs no settings to start. Yours go into a file `settings.env` in the folder `Docker`, one in each line:

```
EmailSettings__SmtpHost=smtp.example.com
EmailSettings__FromEmail=no-reply@example.com
EmailSettings__SmtpPassword='pa$$word#1'
```

Two underscores stand for each level, see [Settings](Install.md#settings). A value with `$` or `#` needs single quotes around it, otherwise Docker
changes it. The file [`appsettings.json`](../Backend/LetsDate/appsettings.json) explains all settings. Then start LetsDate again with the new values:

```bash
docker compose up --detach
```

`docker compose restart` is not enough: it takes the old values again.

Git ignores the file `settings.env`, so passwords can be in it. Let nobody else read it: `chmod 600 settings.env`.

Another port has a file of its own. Write this line into a file `.env` in the same folder, and run the command above:

```
LETSDATE_PORT=8000
```

## HTTPS and the proxy

As shipped, only the computer itself can open LetsDate. A web server on the same computer lets others in, with HTTPS.
[Proxies and sticky sessions](Proxies-and-Sticky-Sessions.md#in-detail) has settings to copy. It passes the requests on to `http://127.0.0.1:5100`.

1. Write the address into `settings.env`, and run `docker compose up --detach`:

   ```
   HttpSettings__PublicUrl=https://letsdate.example.com
   ```

2. Open LetsDate through the proxy, and look for this line in the log (`docker compose logs`):

   ```
   Forwarded headers from 172.18.0.1 are ignored, because it is not a known proxy.
   ```

   LetsDate does not see the proxy itself, but an address inside Docker. It is another one on each computer.
3. Add the address from your log to `settings.env`, and run `docker compose up --detach` once more:

   ```
   HttpSettings__TrustedProxies__0=172.18.0.1
   ```

4. Look again. The line must not come back.

Do this again when the line shows up later. After `docker compose down`, Docker can choose another address.

## Update, backup and restore

Get the new version and run the same script again. The data stays:

```bash
git pull
git submodule update --init
bash run.sh
```

Make a backup first. [Upgrade and backup](Upgrade-and-Backup.md) has the commands.

## Remove it

| Command | What it does |
|---|---|
| `docker compose down` | stops LetsDate and removes the container. The data stays, and `bash run.sh` goes on with it |
| `docker compose down --volumes` | **also deletes the database and the pictures, and nothing brings them back** |
| `docker image rm letsdate` | removes the image, after one of the two above |

## When something goes wrong

These sentences come from the scripts. The sentences of LetsDate itself are on [When it does not start](Install.md#when-it-does-not-start).

| What you see | What to do |
|---|---|
| `Docker with Compose is not installed.` | install it, or only the Compose plugin if you have Docker already |
| `Docker does not answer. Start Docker, and check that you may use it: docker info` | start Docker Desktop, or `sudo systemctl start docker`. On Linux, only root and the group `docker` may use it |
| `Backend/submodules/CommonLibraries is empty.` | run `git submodule update --init` in the folder `LetsDate` |
| `The image was not built. The reason is above. Nothing was started or changed.` | often a download that failed. Run it again |
| `LetsDate does not answer. The end of its log is above.` | the reason is in these lines. Docker starts it again and again until you run the command that the script shows |
| the port is already in use | another program has 5100. Choose [another port](#change-a-setting) |

## In detail

### By hand

The scripts check a few things and then run these commands. You can run them yourself:

| Command | What it does |
|---|---|
| `docker compose up --build --detach` | builds the image and starts the container. The same command brings an update |
| `docker compose logs --follow` | shows the log while it grows. Ctrl+C ends that |
| `docker compose ps` | says whether it runs. `healthy` means that it answers |
| `docker compose stop` | stops it, also after a restart of the computer |
| `docker compose start` | starts it again |

### The container

| | |
|---|---|
| Image | `letsdate`, built on your computer. Docker never looks for it on the internet |
| Port | 8080 in the container, `127.0.0.1:5100` on the computer |
| Data | the volume `letsdate_data`, a folder that Docker looks after. The container sees it as `/app/data` |
| User | number 1654, without special rights. Not root |
| Writing | only into the volume and into `/tmp/letsdate`, which is in memory |
| Log | the last 100 MB |
| Stop | LetsDate has up to 30 seconds to finish its work. After 40, Docker ends it |

Do not take `127.0.0.1` out of `compose.yaml`. Without it, everybody who can reach the computer can open LetsDate without HTTPS. On Linux, a port of
Docker is open even when the firewall `ufw` seems to block it.

### Security fixes

The image contains Linux and .NET. Their versions are written in `Docker/Dockerfile`, so a fix arrives with a new version of LetsDate, or when you
change the version there and build again.

### Other files in the folder

`compose.cluster.yaml` starts two servers with everything they need, see [Try it on one computer](Several-Servers.md#try-it-on-one-computer). The
folder `helm` is for [Kubernetes](Install-Kubernetes.md).

## Sources

- [Compose files](https://docs.docker.com/reference/compose-file/) and
  [the file `.env`](https://docs.docker.com/compose/how-tos/environment-variables/)
- [Docker and the firewall](https://docs.docker.com/engine/network/packet-filtering-firewalls/)
