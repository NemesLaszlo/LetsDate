# Install LetsDate

There are two ways to run LetsDate. They give the same application, and it takes the same settings in both. This page helps you to choose one, and
tells what is the same for both.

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
| one computer or server, or want to try it | [Docker](Install-Docker.md) | one command. Nothing else has to be installed |
| a Kubernetes cluster | [Kubernetes](Install-Kubernetes.md) | with a chart that checks your values. Do not set up a cluster only for LetsDate |

![A decision: with a cluster that somebody looks after take Kubernetes, otherwise Docker. Below each is what one server and several servers need](diagrams/install-ways.png)

*The first question decides. Each way works with one server or with several, and the lowest row says what that needs.*

If you are not sure, take Docker. You can [move to the other way](Upgrade-and-Backup.md#move-to-another-computer-or-another-way) later and keep the
data.

A **container** is a program that runs shut off from the rest of the computer, with everything it needs in one package. This package is called an
**image**. A **cluster** is a group of computers that Kubernetes uses like one.

Nobody publishes a finished image of LetsDate. You build it from the source code, and each guide says how. If you find an image of this
name on the internet, it is from somebody else.

One node, which means one running LetsDate, is enough for most installations. For more than one, read [Several servers](Several-Servers.md).

If many people will use it, read [Planning](Planning.md) first. It helps to choose the database, the place of the photos and the proxy.

## What you need

| | Docker | Kubernetes |
|---|---|---|
| To build | Docker with Compose 2.24.4 or newer | Docker |
| To run | the same | Kubernetes 1.30 or newer, Helm 3 or 4 |
| Another server for the data | no | no |

You also need Git, to get the source code. It is a program that copies a project from the internet and brings its changes later:

```bash
git clone --recurse-submodules https://github.com/NemesLaszlo/LetsDate.git
```

This makes a folder `LetsDate`. With `--recurse-submodules` you also get a library that LetsDate is built with. If you forgot it, run this in the
folder:

```bash
git submodule update --init
```

You need no other server to start. With Docker, LetsDate keeps everything in one folder, the database too. On Kubernetes, the chart brings PostgreSQL and
Redis along. A mail server can come later.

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
   | Docker, proxy on the same computer | `http://127.0.0.1:5100` | an address of Docker, see [Docker](Install-Docker.md#https-and-the-proxy) |
   | Kubernetes | the chart does this | the pods of the ingress controller, see [Kubernetes](Install-Kubernetes.md#step-7-open-it-for-others) |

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

LetsDate says in one line why it cannot start, and then ends. The line begins with "The application cannot start" and names the setting or the reason:

```
The application cannot start: CacheSettings:Type is "SqlServer", but it has to be one of InMemory, Redis.
```

This shows the log:

| Way | Command |
|---|---|
| Docker, in the folder `Docker` | `docker compose logs --tail 100` |
| Kubernetes | `kubectl logs deployment/letsdate-deployment -n letsdate-namespace` |

[Troubleshooting](Troubleshooting.md#the-application-does-not-start) has these lines with what to do, and those that are no problem.

## In detail

### Settings

All settings are in the file `Backend/LetsDate/appsettings.json`, with an explanation of each. You change one with an environment variable, a value that
a program gets when it starts: `EmailSettings__SmtpPort=465` is the value `SmtpPort` in the section `EmailSettings`. With Docker, it goes into the file
`settings.env`. On Kubernetes, you change a copy of the file itself, and passwords go into a Secret.

Every change needs a restart of LetsDate. [Settings](Settings.md) says more about the names, and lists all of them with their options and defaults.

### Where everything is

| | Program | Settings | Data | Log |
|---|---|---|---|---|
| Docker | the image `letsdate` | `Docker/settings.env` | the volume `letsdate_data`, in the container `/app/data` | `docker compose logs`, and a file for each day in the folder `Logs` of the data |
| Kubernetes | the image `letsdate` | `my-appsettings.json`, `my-values.yaml` and your Secrets | the volume `filestore-claim`, in the container `/app/data`, and the database in the volume `postgres-data-claim` | `kubectl logs` |

The volume with the data is the **data folder**. In it are the database `database.db` and the folder `FileStorage` with the pictures. While LetsDate runs,
there can be two more files whose names begin with `database.db`. They belong to the database.

### Ports

| Address | What |
|---|---|
| `http://localhost:5100` | LetsDate with Docker |
| `http://localhost:5101` | the demo with Docker |
| `http://localhost:5110` to `5113` | [two nodes on one computer](Several-Servers.md#try-it-on-one-computer), for trying |
| port 8080 | LetsDate inside a container |

### Commands

Moving to another database, a lost administrator and a few other things are done with a command. [Command line](Command-Line.md#how-to-run-a-command)
says how to run one with Docker and on Kubernetes, and what there is.

## Sources

- [Install Docker with Compose](https://docs.docker.com/get-started/get-docker/)
- [Install Helm](https://helm.sh/docs/intro/install/)
