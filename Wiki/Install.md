# Install LetsDate

There are four ways to run LetsDate. They give the same application, and it takes the same settings everywhere. This page helps you to choose one, and
tells what is the same for all of them.

- [Which way to take](#which-way-to-take)
- [What you need](#what-you-need)
- [Create the administrator at once](#create-the-administrator-at-once)
- [Open it for others](#open-it-for-others)
- [Check that it works](#check-that-it-works)
- [When it does not start](#when-it-does-not-start)
- [In detail](#in-detail)
- [Sources](#sources)

## Which way to take

| You have | Take | Why |
|---|---|---|
| a computer with Docker, or nothing yet and want to try it | [Docker](Install-Docker.md) | one command. Nothing else has to be installed |
| a Linux server | [Linux](Install-Linux.md), or Docker | as a service, it starts with the computer and is updated with one command |
| a Windows server | [Windows](Install-Windows.md) | as a Windows service, next to the others you have |
| a Kubernetes cluster | [Kubernetes](Install-Kubernetes.md) | with a chart that checks your values. Do not set up a cluster only for LetsDate |

If you are not sure, take Docker. You can [move to another way](Upgrade-and-Backup.md#move-to-another-computer-or-another-way) later and keep the
data.

![The four ways side by side, with what runs, where the data is and which address answers](diagrams/install-ways.png)

A **service** is a program that runs in the background, also when nobody is signed in to the computer. A **container** is a program that runs shut off
from the rest of the computer, with everything it needs in one package. This package is called an **image**. A **cluster** is a group of computers
that Kubernetes uses like one.

Nobody publishes a finished program or image of LetsDate. You build it from the source code, and each guide says how. If you find an image of this
name on the internet, it is from somebody else.

One server is enough for most installations. For more than one, read [Several servers](Several-Servers.md).

## What you need

| | Windows and Linux | Docker | Kubernetes |
|---|---|---|---|
| To build | .NET SDK 10 and Node.js 24.15 or newer | Docker with Compose 2.24.4 or newer | Docker |
| To run | ASP.NET Core Runtime 10. On Linux also systemd | the same | Kubernetes 1.30 or newer, Helm 3 or 4 |
| Another server for the data | no | no | no |

You also need Git, to get the source code. It is a program that copies a project from the internet and brings its changes later:

```bash
git clone --recurse-submodules https://github.com/NemesLaszlo/LetsDate.git
```

This makes a folder `LetsDate`. With `--recurse-submodules` you also get two libraries that LetsDate is built with. If you forgot it, run this in the
folder:

```bash
git submodule update --init
```

LetsDate keeps its data in one file and one folder. It needs no database server and no mail server to start.

## Create the administrator at once

**Whoever opens a new installation first can become its administrator.** So each guide installs LetsDate in a way that only your own computer or
server can open it, and you create the administrator before you change that. [First start](First-Start.md) shows the form.

## Open it for others

People reach LetsDate through a **proxy**: a web server that stands in front, has the certificate for HTTPS and passes the requests on. HTTPS encrypts
the way between the browser and the server. Without it, everybody on the way can read the passwords.

1. Get a name for LetsDate, such as `letsdate.example.com`, that leads to the computer with the proxy, and a certificate for this name.
2. Set up the proxy. [Proxies and sticky sessions](Proxies-and-Sticky-Sessions.md) has settings to copy for nginx, Traefik, HAProxy and IIS.
3. Let it pass the requests on to LetsDate, and tell LetsDate about it:

   | Way | Address behind the proxy | `HttpSettings:TrustedProxies` |
   |---|---|---|
   | Windows or Linux, proxy on the same computer | `http://127.0.0.1:5100` | `127.0.0.1` |
   | Docker, proxy on the same computer | `http://127.0.0.1:5100` | an address of Docker, see [Docker](Install-Docker.md#https-and-the-proxy) |
   | Kubernetes | the chart does this | `trustedProxies` in your values, see [Kubernetes](Install-Kubernetes.md#open-it-for-others) |

   `HttpSettings:PublicUrl` gets the address that people type, such as `https://letsdate.example.com`.
4. Start LetsDate again, and open the address on another computer.

In the settings of the proxy, write `127.0.0.1` and not `localhost`. The second one can also mean the address `::1`, which is not on your list.

**Keep the port of LetsDate closed for others.** As shipped it is. The proxy is the only way in.

## Check that it works

The address `/health/ready` says whether LetsDate can work. On the server:

```bash
curl http://localhost:5100/health/ready
```

```json
{"status":"Healthy","checks":{"database":"Healthy","cache":"Healthy","files":"Healthy"}}
```

| Answer | Meaning |
|---|---|
| `Healthy` | everything answers |
| `Degraded` | the database answers, and the cache or the file store does not. The status is still 200, and most of LetsDate works |
| `Unhealthy`, with the status 503 | the database does not answer, or LetsDate is about to stop |

Then open the page in a browser. In the log, the last line of a start is "The application is ready and listens on ...".

## When it does not start

LetsDate says in one line why it cannot start, and then ends. Each guide says where the log is. The line begins with "The application cannot start",
and the word in brackets names the step:

| What the line says | What to do |
|---|---|
| `The application cannot start: DatabaseSettings:Type is "Postgres", but DatabaseSettings:ConnectionString is empty.` | a setting is missing or wrong, and the line names it. There is a line for each problem |
| `The application cannot start: CacheSettings:Type is "SqlServer", but it has to be one of InMemory, Redis.` | a typing error, or a value that does not exist. The line lists those that do |
| `The application cannot start (settings): ...` with `appsettings.json` and `LineNumber` | the file is not valid JSON. Often a comma or a quotation mark is missing. The number counts from 0, so look one line further down. A backslash is written twice |
| `The application cannot start (file store): ...` | the folder for the files cannot be created or written. The account that runs LetsDate needs the right to write there |
| `The application cannot start (database): ...` | the database does not answer, refuses the login, or its file cannot be opened. The rest of the line is what the database said |
| `The application cannot start (addresses): ...` | another program uses the port already, or the account may not use it. Choose another port |

These lines are warnings or notes. LetsDate starts all the same:

| What the log says | Meaning |
|---|---|
| `The cache does not answer, and the application starts without it.` | Redis is away. See [When something is away](Several-Servers.md#when-something-is-away) |
| `The addresses ... from --urls or ASPNETCORE_URLS are not used, because HttpSettings:Urls is set.` | write the addresses into `HttpSettings:Urls` |
| `appsettings.json is read-only. New settings have their defaults until the file is updated` | normal in a container |

If the line is not enough, set `Serilog:MinimumLevel:Default` to `Debug` for one start. The log then has all details of the failure.

## In detail

### Settings

All settings are in the file `appsettings.json`, with an explanation of each. There are two ways to change one:

| Way | Used by | Example |
|---|---|---|
| in the file | Windows, Linux | `"Port": 465` in the section `EmailSettings` |
| as an environment variable, a value that a program gets when it starts | Docker, Kubernetes | `EmailSettings__Port=465` |

In the name of a variable, two underscores stand for each level. The entries of a list are numbered from 0: `HttpSettings__TrustedProxies__0`. A
variable comes before the file. In this wiki, `EmailSettings:Port` is the short form for both.

Every change needs a restart of LetsDate.

### Where everything is

| | Program | Settings | Data | Log |
|---|---|---|---|---|
| Windows | `C:\Program Files\LetsDate` | `appsettings.json` in the same folder | `C:\ProgramData\LetsDate` | `C:\ProgramData\LetsDate\logs`, a file for each day |
| Linux | `/opt/letsdate` | `appsettings.json` in the same folder | `/var/lib/letsdate` | `journalctl -u letsdate` |
| Docker | the image `letsdate` | `Docker/settings.env` | the volume `letsdate_data`, in the container `/data` | `docker compose logs` |
| Kubernetes | the image `letsdate` | your values and your Secrets | the volume `letsdate-data`, in the container `/data` | `kubectl logs` |

In the data folder are the database `letsdate.db` and the folder `files` with the pictures. While LetsDate runs, there can be two more files whose
names begin with `letsdate.db`. They belong to the database.

### Ports

| Address | What |
|---|---|
| `http://localhost:5100` | LetsDate on Windows, on Linux and with Docker |
| `http://localhost:5101` | the demo with Docker |
| `http://localhost:5110` to `5113` | [two servers on one computer](Several-Servers.md#try-it-on-one-computer), for trying |
| port 8080 | LetsDate inside a container |

### Commands

Moving to another database and a few other things are done with a command. A command is the program with some words behind it. It uses the settings of
the installation, does its work and ends. This one shows all of them:

| Way | Command |
|---|---|
| Windows, in a PowerShell that was started as administrator | `& 'C:\Program Files\LetsDate\LetsDate.exe' help` |
| Linux | `sudo sh -c 'cd /var/lib/letsdate && runuser -u letsdate -- /opt/letsdate/LetsDate help'` |
| Docker, in the folder `Docker` | `docker compose exec app dotnet LetsDate.dll help` |
| Kubernetes | `kubectl exec deployment/letsdate --namespace letsdate -- dotnet LetsDate.dll help` |

In place of `help` you write the command. `--help` behind a command explains it.

| Command | What it does |
|---|---|
| `database migrations list` | shows the changes of the tables, and which of them this database has |
| `database migrations migrate` | brings the tables to the latest version. LetsDate does this by itself at every start |
| `database migrations script` | shows the SQL, for a company in which somebody has to approve it |
| `database copy` | copies all data to another database, also of another kind. **It deletes what is in the target** |
| `database clear` | **deletes all rows** |
| `accounts make-admin anna` | makes the account `anna` an administrator, see [Permissions](Permissions.md) |

`copy` and `clear` do nothing until you add `--accept-data-loss`. Stop LetsDate before you run one of them, and make a
[backup](Upgrade-and-Backup.md). With Docker, a stopped LetsDate needs `docker compose run --rm app` in place of
`docker compose exec app dotnet LetsDate.dll`.

## Sources

- [Install .NET on Windows, Linux and macOS](https://learn.microsoft.com/dotnet/core/install/)
- [Install Docker with Compose](https://docs.docker.com/get-started/get-docker/)
- [Install Helm](https://helm.sh/docs/intro/install/)
