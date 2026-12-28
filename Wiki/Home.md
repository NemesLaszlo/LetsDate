# LetsDate

LetsDate is a dating site that you run yourself: profiles with photos, a page to discover people one at a time, likes, and a chat. This wiki is for
people who use it, for people who install it and look after it, and for those who want to know how it works inside.

**New here?** [Look around with the demo](Install-Docker.md#look-around-first-the-demo). It takes one command.

## Use it

| Page | What is there |
|---|---|
| [Profile and photos](Profile-and-Photos.md) | register, fill in a profile, add photos, and what happens to them |
| [Discover and members](Discover-and-Members.md) | find people, filters, likes and passes |
| [Messages](Messages.md) | write to somebody, send pictures |
| [Safety](Safety.md) | block or report somebody |
| [Privacy](Privacy.md) | who sees what about you, how to get your data, and what is left after you delete the account |

## Install it

| Page | What is there |
|---|---|
| [Planning](Planning.md) | what to decide before: database, cache, files, proxy, size |
| [Install LetsDate](Install.md) | the two ways, and what is the same for both |
| [Docker](Install-Docker.md) | on one computer, with one command |
| [Kubernetes](Install-Kubernetes.md) | in a cluster, with a Helm chart |
| [First start](First-Start.md) | create the first administrator |
| [Demo data](Demo-Data.md) | invented members, to try things |

## Set it up

| Page | What is there |
|---|---|
| [Settings](Settings.md) | every setting with its options and its default |
| [Databases and files](Databases-and-Files.md) | SQLite, PostgreSQL, SQL Server or MySQL, and where the photos are kept |
| [Login and mail](Login-and-Mail.md) | how people sign in, and the mail server |
| [Proxies and sticky sessions](Proxies-and-Sticky-Sessions.md) | HTTPS, with settings to copy for nginx, Traefik, HAProxy and IIS |
| [Several servers](Several-Servers.md) | a multi-node installation: what the nodes share, and how to add one |
| [Security](Security.md) | what protects LetsDate, and what you have to do yourself |

## Look after it

| Page | What is there |
|---|---|
| [Permissions](Permissions.md) | who may do what |
| [Moderation](Moderation.md) | approve photos, and decide about reports |
| [Upgrade and backup](Upgrade-and-Backup.md) | bring a new version, make a copy, go back to it |
| [Troubleshooting](Troubleshooting.md) | something does not work: the lines of the log, and what to do |
| [Scheduled jobs](Scheduled-Jobs.md) | how LetsDate does work by itself at fixed times |
| [Command line](Command-Line.md) | move to another database, get back in without an administrator |

## How it works inside

| Page | What is there |
|---|---|
| [Chat](Chat.md) | the way of a message, and why none is lost |
| [Chat transports](Chat-Transports.md) | WebSockets, Server-Sent Events and long polling |

Many pages end with a part "In detail". You do not need it to use LetsDate. It has the exact values and the reasons.
