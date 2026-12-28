# Several servers

One server is enough for most installations of LetsDate. With two or more, the application goes on when one of them stops, and there is room for more
people at the same time. This page says what the servers have to share, what Redis is for, and what happens when a part is away.

- [What the servers share](#what-the-servers-share)
- [Why the chat needs Redis](#why-the-chat-needs-redis)
- [Why the chat needs sticky sessions](#why-the-chat-needs-sticky-sessions)
- [When something is away](#when-something-is-away)
- [Set it up](#set-it-up)
- [Check that it works](#check-that-it-works)
- [Try it on one computer](#try-it-on-one-computer)
- [In detail](#in-detail)
- [Sources](#sources)

## What the servers share

![Two servers behind a proxy, with one database, Redis and one file store](diagrams/several-servers.png)

Every server runs the same application and can answer every request. In front of them stands a proxy, which gives each browser a server. Nothing
important is kept in the memory of one server, so it does not matter which one you get, and none of them is the main one.

| Part | What it keeps |
|---|---|
| Database | everything that must last: accounts, logins, messages, likes, blocks |
| File store | photos and pictures |
| Redis | who is online at the moment, and news on its way from one server to another |

Redis is a small, very fast database that keeps its data in memory. It is made for things that are needed right now and may be gone tomorrow.

## Why the chat needs Redis

Anna is connected to server 1 and Ben to server 2. Anna sends a message. Server 1 saves it in the database, but it has no line to Ben. Only server 2
has one.

So server 1 calls out through Redis: "news for Ben". All servers listen, and server 2 passes it on to him. This is called a backplane, after the board
in a computer that connects the other boards.

| Redis does | Redis does not |
|---|---|
| carry news between the servers | keep messages. They are in the database, before Redis hears of them |
| know who is online | keep logins, limits or unread messages. They are in the database too |
| | replace sticky sessions |
| | deliver later what it could not deliver |

The last one sounds worse than it is. The browser notices what is missing and asks the database, see
[Why no message is lost](Chat.md#why-no-message-is-lost).

## Why the chat needs sticky sessions

Two of the three ways in which the browser stays in touch are made of many requests that belong together. The server that began the connection knows
it, and the others do not. The proxy therefore has to send all requests of a browser to the same server. This is called sticky sessions.

WebSockets, the third way, is a single line. But before it opens, the browser asks a question, and the line must reach the server that answered it. So
sticky sessions are needed here too, unless WebSockets is the only way that is on. Then the question is left out.

[Proxies and sticky sessions](Proxies-and-Sticky-Sessions.md) explains this with a picture and has settings for nginx, Traefik and HAProxy.

## When something is away

| Away | What people notice |
|---|---|
| One server | The browsers that were connected to it connect to another one within seconds. Nobody has to sign in again. A message that was on its way is sent again and is there once |
| Redis | Messages are saved as before. People on the same server and on others get them at the next question of their browser, about half a minute later at most, or within 5 seconds if their chat says "Slow connection". No dots, no "is typing" |
| File store | Photos and pictures do not load and cannot be sent. Texts work |
| Database | Nothing works until it is back. If this must not happen, the database needs a second server of its own |

## Set it up

1. **Use a database server**: PostgreSQL, SQL Server or MySQL. SQLite is a file on one computer and cannot be shared.
2. **Install Redis**, close to the servers, best in the same data center. Every piece of news goes through it.
3. **Use a file store that all servers reach**: a cloud store or S3, or a network share that is mounted on every server at the same place.
4. **Give every server the same settings.** These are the ones that matter here:

   | Setting | Default | Value for several servers |
   |---|---|---|
   | `ConnectionStrings:InternalDbType` | `Sqlite` | `MsSql`, `Postgres` or `MySql` |
   | `ConnectionStrings:InternalDb` | `Data Source=database.db` | the server, the database and the login |
   | `CacheSettings:Type` | `InMemory` | `Redis` |
   | `CacheSettings:RedisCacheSettings:Configuration` | empty | address and options of Redis, for example `redis.example.com:6380,password=...,ssl=true` |
   | `CacheSettings:RedisCacheSettings:InstanceName` | `letsdate:` | the start of all names in Redis. Two installations that share a Redis need different ones |
   | `FileStorage:Type` | `Physical` | a store that all servers reach, or `Physical` with the share in `FileStorage:Physical:RootPath` |
   | `HttpSettings:PublicUrl` | empty | the address of the proxy, as people type it |
   | `HttpSettings:TrustedProxies` | empty | the addresses of the proxy |

   As environment variables:

   ```
   ConnectionStrings__InternalDbType=Postgres
   ConnectionStrings__InternalDb=Host=db.example.com;Port=5432;Database=letsdate;Username=letsdate;Password=...
   CacheSettings__Type=Redis
   CacheSettings__RedisCacheSettings__Configuration=redis.example.com:6380,password=...,ssl=true
   HttpSettings__PublicUrl=https://letsdate.example.com
   HttpSettings__TrustedProxies__0=10.20.30.4
   ```

   The database and Redis settings hold passwords. Keep them where you keep your other secrets, and not in a file that goes into version control.
5. **Switch on sticky sessions** in the proxy, and let it ask `/health/ready`.

These settings apply after a restart.

**The application cannot see that there is a second server.** If one of these steps is forgotten, it starts anyway. With the cache in memory, the chat
between two people on different servers is slow, and the dots are wrong. The log says at the start which settings support a single node only, a node
being one server: as a note, and on Kubernetes as a warning. The Helm chart for Kubernetes checks the settings, and it refuses more than
one server with SQLite, with the cache in memory or with a folder that cannot be shared.

## Check that it works

1. The page Administration > Status lists the chat connections of each server. It also says whether Redis is connected.
2. Open the application in two browsers with two members. Click the dot in the chat on both sides: the panel has the short name of the server. If both
   have the same one, open another private window, until they differ.
3. Write from one to the other. The message has to appear at once. If it takes up to half a minute, the servers do not hear each other through Redis.
4. Stop one of the servers. Its browser says "Reconnecting" and then names the other server. The messages are all there.

## Try it on one computer

The file `Docker/compose.cluster.yaml` starts two servers with everything they need on your own computer. **It is for trying only.** Its passwords are
public, there is no HTTPS, and when this computer stops, everything stops.

![Two servers on one computer, with the proxy, the database, Redis, the file store and the mail catcher](diagrams/cluster-file.png)

You need Docker with Compose, see [Docker](Install-Docker.md#before-you-start). In the folder `Docker`:

```bash
docker compose --file compose.cluster.yaml up --build --detach --wait
```

| Address | What |
|---|---|
| `http://localhost:5110` | LetsDate through the proxy, as people would use it |
| `http://localhost:5111` | server 1 alone |
| `http://localhost:5112` | server 2 alone |
| `http://localhost:5113` | the mails that LetsDate has sent. A mail catcher shows them, and none leaves this computer |

This script checks that both servers answer, that a browser stays on one of them, and that the other one takes over when server 1 stops. It takes
about half a minute:

```bash
bash smoke.sh
```

At the end it says `All checks passed.` A line that begins with `WRONG` names what does not work, with what was expected and what was found.

This removes everything, with the data:

```bash
docker compose --file compose.cluster.yaml down --volumes
```

It has a name, ports and volumes of its own, so it does not touch an installation on the same computer.

## In detail

### Where everything lives

| What | Where |
|---|---|
| Messages, their numbers, delivered and read marks, unread counts, likes, passes, blocks, limits | database |
| Logins, and the keys that protect cookies | database |
| Settings changed on the page Administration > Settings | database; every server has them within about 10 seconds |
| Who is online | Redis |
| Which connection is on which server | the memory of that server. Messages for others go through the backplane |
| Whose online state a browser wants to see | the connection. The browser says it again after every new connection |
| "Is typing" | nowhere |
| Messages that are not sent yet | the browser tab |

### Two servers at the same moment

Two servers can get requests at the same instant that do not go together. The database decides each time, never the memory of a server:

| Both at once | What happens |
|---|---|
| Two messages in one conversation | one waits for the other for a moment. Each gets its own number, without a hole |
| The same message twice | one is saved, and both requests get the same answer |
| A message and a block | whichever takes the row of the conversation first. After the block, nothing more is saved |
| Two reports of "read" | the higher number stays |
| Two people like each other, or one opens the same conversation twice | the database allows each entry once; the second request gets the one that is there |
| The clean-up that runs every hour | one server claims it. A second run would do no harm |

### The backplane

It is the Redis backplane of SignalR. The channels in Redis begin with `<InstanceName>signalr`, so with `letsdate:signalr` as shipped. Redis does not
save what goes through them. A server that is not connected at that moment does not get it.

### Who is online

For each member, Redis has a list of open connections under `<InstanceName>presence:<member id>`. Each entry has an end time:

| | |
|---|---|
| An entry is valid | for 90 seconds |
| Each server renews the entries of its connections | every 30 seconds |
| A person counts as online | when at least one entry is still valid |
| The clock | that of Redis, so it does not matter if the servers' clocks differ |

A server that crashes cannot take its entries away. They end by themselves after at most 90 seconds. Until then, somebody can seem to be online who is
not.

When Redis does not answer, the application does not guess. It shows no dots.

### When Redis is away

- **Sending.** The message is saved and answered. The server tries the push for 2 seconds at most, so the sender waits no longer than about 3 seconds.
  After a failure it leaves out pushes for 5 seconds and then tries again, so not every message waits.
- **Receiving.** The browser asks the database about every 30 seconds and gets what is missing.
- **New connections** can fail, because a server has to register them with the backplane. The browser then uses ordinary requests, says "Slow
  connection" and asks every 5 seconds.
- **Health.** `/health/ready` still answers 200. If it did not, the proxy would take every server out, although nearly everything works.
- **Redis is back.** The servers connect again by themselves, and nothing has to be restarted. The dots are back within about 30 seconds.

The messages are therefore safe with a single Redis. A second one as a reserve only makes the slow time shorter.

### When a server stops

A planned stop, for example for an update:

1. `/health/ready` answers 503 from the first moment, so that the proxy sends nobody new. Requests that are running are finished.
2. The server closes its chat connections.
3. Each browser waits a random time up to 2 seconds and connects again. The proxy gives it another server. The random time keeps the browsers from
   arriving all at once.
4. The browser asks for everything it missed, and sends again what had no answer.

The proxy has to notice step 1 quickly, so let it ask every 2 seconds. Until it has noticed, it can still send a browser to the server that stops.
This browser has to try twice, which takes a few seconds more. It can happen with `Docker/compose.cluster.yaml`, where a server stops without a wait.

In Kubernetes, the chart gives a server 5 seconds before it begins to stop, so that the proxy has noticed by then (`preStop`), and 45 seconds in all
(`terminationGracePeriodSeconds`).

A crash is the same without step 1. A message was either saved or not. If it was, the browser gets the saved one back when it sends again. If not, it
is saved now.

### How many servers

Each piece of news goes to Redis and from there to every server, also to those that have nobody to pass it to. This is no problem for a few servers.
Before you add one, look at what is busy: another application server does not help a slow database.

## Sources

- [Hosting and scaling SignalR](https://learn.microsoft.com/aspnet/core/signalr/scale): why several servers need sticky sessions and a backplane
- [Redis backplane for SignalR](https://learn.microsoft.com/aspnet/core/signalr/redis-backplane): what is lost while Redis is away, the prefix, and
  the advice about the data center
