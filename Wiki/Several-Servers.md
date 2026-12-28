# Several servers (multi-node)

A **node** is one running LetsDate: a program on a server, a container, or a pod on Kubernetes. A **single-node** installation has one of them, and
that is enough for most. A **multi-node** installation has two or more behind one address. It goes on when one node stops, and it has room for more
people at the same time.

This page says what the nodes have to share, what stays on each of them, what the load balancer has to do, and how to add a node.

- [How the nodes work together](#how-the-nodes-work-together)
- [Database](#database)
- [Cache](#cache)
- [File storage](#file-storage)
- [Keys and settings](#keys-and-settings)
- [Scheduled jobs and the time zone](#scheduled-jobs-and-the-time-zone)
- [Load balancer](#load-balancer)
- [Kubernetes](#kubernetes)
- [A log folder for each node](#a-log-folder-for-each-node)
- [Set it up](#set-it-up)
- [Check that it works](#check-that-it-works)
- [When something is away](#when-something-is-away)
- [Try it on one computer](#try-it-on-one-computer)
- [In detail](#in-detail)
- [Sources](#sources)

## How the nodes work together

![A load balancer in front of two nodes, which share one database, Redis and one file storage](diagrams/several-servers.png)

Every node runs the same application and can answer every request. In front of them stands a **load balancer**, a proxy that gives each browser one of
the nodes. No node is the main one, and nothing important is only in the memory of one of them.

The nodes do not know each other. They stay in step because they use the same three stores:

| Shared by all nodes | What it holds | What it has to be |
|---|---|---|
| Database | everything that must last: accounts, messages, likes, blocks, and when a scheduled job last ran | SQL Server, PostgreSQL or MySQL. Not SQLite |
| Cache | who is online at the moment, and news on its way from one node to another | Redis. Not `InMemory` |
| File storage | photos and the pictures of the chat | a store in the cloud, or a folder that every node can open |

**The application cannot see that there is a second node.** If one of the three is not shared, it starts all the same, and things go wrong later. So it
writes a line into the log at the start when a setting is good for a single node only, see
[What the log says about a second node](#what-the-log-says-about-a-second-node).

## Database

All nodes use the same database, with the same three settings: `ConnectionStrings:InternalDbType`, `ConnectionStrings:InternalDb` and
`ConnectionStrings:Schema`. SQLite is a file on the disk of one computer and cannot be shared. On a network share it breaks sooner or later. If you
have SQLite now, [Move to another database](Command-Line.md#move-to-another-database) brings the data over.

A new version of LetsDate may need new tables or columns. Each node looks after that when it starts. This is called a **migration**. Two nodes that
change the same tables at once would get in each other's way, so there is a **lock** in the database, a sign that says "taken":

![Node 1 takes the lock and changes the tables, node 2 waits, then finds nothing to do, and both are ready](diagrams/two-nodes-start.png)

You can start all nodes together, also with an empty database. There is nothing to set.

The log of the node that was first:

```
Migrating database
Migration complete
The application is ready and listens on http://[::]:8080
```

The log of a node that had to wait has one line more:

```
Migrating database
Another node is migrating the database; waiting up to 00:10:00 for its migration lock (PostgreSQL advisory lock 4711 in postgres)
Migration complete
The application is ready and listens on http://[::]:8080
```

What is in the brackets depends on the database. The other lines that can appear are under [The migration lock](#the-migration-lock).

## Cache

A cache is a fast store for things that are needed right now and may be gone tomorrow.

| `CacheSettings:Type` | With more than one node |
|---|---|
| `Redis` | shared. Every node needs the same server and the same `CacheSettings:RedisCacheSettings:InstanceName`, the beginning of all names in Redis |
| `InMemory` (default) | not shared. Every node has a cache of its own in its memory |

**Redis** is a small database server that keeps its data in memory. The chat needs it for this: Anna is connected to node 1 and Ben to node 2. Anna
sends a message. Node 1 saves it in the database, but it has no line to Ben. So it calls out through Redis: "news for Ben". All nodes listen, and
node 2 passes it on. This is called a **backplane**, after the board in a computer that connects the other boards.

| Redis does | Redis does not |
|---|---|
| carry news between the nodes | keep messages. They are in the database before Redis hears of them |
| know who is online | keep logins, limits or unread messages. They are in the database too |
| | replace [sticky sessions](#why-the-chat-needs-sticky-sessions) |
| | deliver later what it could not deliver. The browser notices and asks the database, see [Why no message is lost](Chat.md#why-no-message-is-lost) |

### What stays on one node with InMemory

If you run two nodes and leave the cache at `InMemory`, nothing is lost, but people on different nodes do not hear of each other at once:

| What | What people on another node notice |
|---|---|
| A new message | It comes at the next question of the browser, after up to half a minute |
| "Delivered" and "Read" | The same |
| "Is typing" | It never shows up |
| Who is online | The dots are wrong. Somebody on another node seems to be away |

## File storage

A photo that is only on the disk of node 1 is missing for everybody whose request reaches node 2. So either

- take a store in the cloud: `AzureBlob`, `AmazonS3`, `Minio`, `Box`, `SharePoint` or `GoogleCloudStorage`. They work with several nodes as they are, or
- stay with `Physical` and set `FileStorage:Physical:RootPath` to a folder on a network share that every node can open. The account that runs LetsDate
  needs the right to read, write and delete there, on each node.

The files do not move when you change the type. [Databases and files](Databases-and-Files.md#move-the-files-to-another-store) says how to bring them
over, and has the settings of each store.

## Keys and settings

Give every node the same settings, with the same `appsettings.json` or the same environment variables. These have to be equal:

| Setting | Why |
|---|---|
| `ConnectionStrings:InternalDbType`, `:InternalDb`, `:Schema` | there is one database |
| `CacheSettings:Type`, and the block `CacheSettings:RedisCacheSettings` | with another `InstanceName`, a node does not hear the others |
| `FileStorage:Type`, and the block of this type | a photo has to be where all nodes look for it |
| `ChatSettings` | otherwise the rules for a member depend on the node |
| `PhotoSettings`, `ProfileSettings`, `SafetySettings` | the same |
| the interval of a scheduled job | from it the nodes work out whether the job is due |

Only the log folder may differ, and `HttpSettings:Urls` when the nodes listen on different addresses.

LetsDate reads the settings when it starts. After a change, change every node and restart each of them. All settings are on [Settings](Settings.md).

The keys that protect the login cookies are in the database, so every node accepts a cookie from every other one, and there is no key to copy. If you
encrypt them with a certificate, every node needs the same file, see
[The keys behind the cookies](Login-and-Mail.md#the-keys-behind-the-cookies).

## Scheduled jobs and the time zone

A scheduled job is work that LetsDate does by itself at fixed times. Every node has the timer of every job. When it rings, the node asks the database
whether another one has done this run already. The first node takes the run, the others skip it, so the work is done once. You do not have to choose a
node for the jobs. [Scheduled jobs](Scheduled-Jobs.md) has more, also which jobs there are.

**Give all nodes the same time zone**, and let the operating system keep the clock right. A time such as "at 3 in the morning" means the local time of
the node. The times in the log are local too, and two logs are easier to compare when both have the same.

A container has UTC, the time of London in winter, if nobody says otherwise. The environment variable `TZ` changes it:

```
TZ=Europe/Berlin
```

The times in the database are always UTC and do not depend on this.

## Load balancer

The nodes speak plain HTTP on the addresses in `HttpSettings:Urls`. The load balancer has the certificate and speaks HTTPS with the browsers.

| What it has to do | Why |
|---|---|
| HTTPS towards the browsers | without it, everybody on the way can read passwords and messages |
| Reach each node at the address in `HttpSettings:Urls` | the shipped `http://localhost:5100` accepts only the same computer. For another one, set for example `http://+:5100`, and let the firewall allow only the load balancer. The Docker image listens on `http://+:8080` already |
| **Sticky sessions**: send a browser to the same node every time | a connection of the chat exists on one node only, see [below](#why-the-chat-needs-sticky-sessions) |
| Pass on WebSockets | the best way for the chat |
| Wait at least 100 seconds without data | the chat keeps a line open on which nothing may be said for up to 90 seconds |
| Pass answers on at once, without buffering | otherwise the chat hangs with one of its three ways |
| Accept requests a little larger than `PhotoSettings:MaxUploadSize`, 11 MB as shipped | otherwise it refuses large photos before LetsDate sees them |
| Ask each node `/health/ready`, best every 2 seconds, and send nobody to a node that does not answer 200 | a node that stops or has lost its database says 503 |
| Set `X-Forwarded-For`, `X-Forwarded-Proto` and `X-Forwarded-Host` | so LetsDate can know who asks, and that it was over HTTPS |

[Proxies and sticky sessions](Proxies-and-Sticky-Sessions.md) has all of this ready to copy for nginx, Traefik and HAProxy.

### Why the chat needs sticky sessions

There are three ways in which the browser stays in touch with the server. Two of them are made of many requests that belong together. The node that
began the connection knows it, and the others do not. So all requests of one browser have to reach the same node.

WebSockets, the third way, is a single line. But before it opens, the browser asks a question, and the line must reach the node that answered it. So
sticky sessions are needed here too. The one exception is an installation in which WebSockets is the only way that is on. Then the browser leaves the
question out.

Sticky sessions have nothing to do with the login. When a node stops, the load balancer picks another one for its browsers, and nobody has to sign in
again.

## Kubernetes

The chart starts one pod. The value `replicas` says how many there are:

```yaml
replicas: 2
database:
  type: Postgres
cache:
  type: Redis
files:
  type: AmazonS3
```

The logins of the three go into a Secret, see [Change a setting](Install-Kubernetes.md#change-a-setting).

**The chart refuses values that cannot work with several pods**, and changes nothing in the cluster then. It names all reasons at once, below
`The chart refuses these values:`

| The line begins with | What to set |
|---|---|
| `replicas is 2, but database.type is Sqlite` | `database.type` to `MsSql`, `Postgres` or `MySql` |
| `replicas is 2, but cache.type is InMemory` | `cache.type` to `Redis` |
| `replicas is 2, but files.type is Physical and data.accessMode is ReadWriteOnce` | `files.type` to a store in the cloud, or `data.accessMode` to `ReadWriteMany`. The second one needs a storage class that several nodes can use at once, usually a network share |

Or set `replicas` to 1. The chart cannot see whether your ingress controller has sticky sessions. After the installation it reminds you of them, and
`values.yaml` has the lines for several controllers, under `service.annotations` and `ingress.annotations`.

If you raise the number with `kubectl scale`, nobody checks the values. Change `replicas` in your file instead, and run `helm upgrade`.

## A log folder for each node

Two programs cannot write into the same log file. The setting is `Serilog:WriteTo:1:Args:path`, and as shipped it is the folder `Logs` next to the
application:

- **Each node with a disk of its own**: nothing to do.
- **All nodes with one shared folder**: give each one a path of its own, for example

  ```
  Serilog__WriteTo__1__Args__path=/mnt/letsdate/logs/node-1/log-.txt
  ```

- **Kubernetes**: nothing to do. The log of each pod is in `kubectl logs`, and its file is in a folder that belongs to this pod alone and is gone with
  it. If the files should stay, make a volume and write the name of its claim into `logs.existingClaim`. It has to be able to do `ReadWriteMany`, and
  the user with the number 1654 has to be able to write there. Each file has the name of its pod. Delete those of pods that are gone from time to time.

When you look for the reason of a problem, look at the logs of all nodes. A request is in the log of the node that answered it. The first line of each
start names the computer: `LetsDate 2.0.0 starts on node-1, instance ...`.

## Set it up

You have a single node now, and want to add another one:

1. **Make a backup**, see [Upgrade and backup](Upgrade-and-Backup.md).
2. **Use a database server.** With SQLite, move the data first, see [Move to another database](Command-Line.md#move-to-another-database).
3. **Install Redis**, close to the nodes, best in the same data center. Every piece of news goes through it.
4. **Use a file storage that all nodes reach**, and copy the files there, see [File storage](#file-storage).
5. **Change the settings of the first node and restart it.** As environment variables:

   ```
   ConnectionStrings__InternalDbType=Postgres
   ConnectionStrings__InternalDb=Host=db.example.com;Port=5432;Database=letsdate;Username=letsdate;Password=...
   CacheSettings__Type=Redis
   CacheSettings__RedisCacheSettings__Configuration=redis.example.com:6380,password=...,ssl=true
   FileStorage__Type=AmazonS3
   ```

   The values for the file storage are on [Databases and files](Databases-and-Files.md#a-store-in-the-cloud). Passwords belong where you keep your other
   secrets, and not in a file that goes into version control.
6. **Look at the log.** The line that begins with `Before you add a second node` must be gone. With `Physical` it stays, because LetsDate cannot see
   whether a folder is shared.
7. **Install the same version of LetsDate on the second node**, with the same settings and the same time zone. Do not create an administrator there.
   Yours is in the database.
8. **Open `/health/ready` on the second node.** It has to say `Healthy` for the database, the cache and the files.
9. **Add the node to the load balancer**, with sticky sessions and the question for `/health/ready`.
10. **Tell all nodes about the load balancer**, see
    [Tell the application about the proxy](Proxies-and-Sticky-Sessions.md#tell-the-application-about-the-proxy).

For a third node, begin with step 7.

## Check that it works

1. Open LetsDate in two browsers with two members. Click the dot in the chat on both sides: the panel has the short name of the node. If both have the
   same one, open another private window, until they differ.
2. Write from one to the other. The message has to appear at once. If it takes up to half a minute, the nodes do not hear each other through Redis.
3. Send a picture, and look at it on the other side. If it is missing there, the file storage is not shared.
4. Stop one of the nodes. Its browser says "Reconnecting" and then names the other node. The messages are all there.

## When something is away

| Away | What people notice |
|---|---|
| One node | The browsers that were connected to it connect to another one within seconds. Nobody has to sign in again. A message that was on its way is sent again and is there once |
| Redis | Messages are saved as before. The others get them at the next question of their browser, about half a minute later at most, or within 5 seconds if their chat says "Slow connection". No dots, no "is typing" |
| File storage | Photos and pictures do not load and cannot be sent. Texts work |
| Database | Nothing works until it is back. If this must not happen, the database needs a second server of its own |
| Load balancer | Nobody can reach LetsDate, although all nodes run. The same is true here |

## Try it on one computer

The file `Docker/compose.cluster.yaml` starts two nodes with everything they need on your own computer. **It is for trying only.** Its passwords are
public, there is no HTTPS, and when this computer stops, everything stops.

![Two servers on one computer, with the proxy, the database, Redis, the file store and the mail catcher](diagrams/cluster-file.png)

You need Docker with Compose, see [Docker](Install-Docker.md#before-you-start). In the folder `Docker`:

```bash
docker compose --file compose.cluster.yaml up --build --detach --wait
```

| Address | What |
|---|---|
| `http://localhost:5110` | LetsDate through the proxy, as people would use it |
| `http://localhost:5111` | node 1 alone, `server-1` in the file |
| `http://localhost:5112` | node 2 alone, `server-2` in the file |
| `http://localhost:5113` | the mails that LetsDate has sent. A mail catcher shows them, and none leaves this computer |

This shows the start of both, with the line of the node that waits for the lock if they met there:

```bash
docker compose --file compose.cluster.yaml logs server-1 server-2
```

This script checks that both nodes answer, that a browser stays on one of them, and that the other one takes over when node 1 stops. It takes about
half a minute:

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

### What the log says about a second node

LetsDate looks at three settings at each start: the database `Sqlite`, the cache `InMemory` and the file storage `Physical`.

Outside Kubernetes it writes one line at the level `Information`, with the settings that it found:

```
Before you add a second node, look at these settings: ConnectionStrings:InternalDbType Sqlite, CacheSettings:Type InMemory, FileStorage:Type Physical. A multi-node installation needs a database server, Redis, and a file storage that all nodes reach
```

With a single node this is only a note. On Kubernetes a second node is one number away, so there it is a warning for each setting:

```
ConnectionStrings:InternalDbType Sqlite supports a single node only: every node would have a database of its own. Multi-node installations need MsSql, Postgres or MySql
CacheSettings:Type InMemory supports a single node only: chat messages and the online status would not reach people on the other nodes at once. Multi-node installations need Redis
FileStorage:Type Physical needs a folder that all nodes share in FileStorage:Physical:RootPath. Otherwise photos are missing on the nodes that did not store them
```

These lines never stop the start. They also appear with a single pod, where you can ignore them.

### The migration lock

| | |
|---|---|
| A node that waits asks again | every second |
| It waits at most | 10 minutes |
| When the node with the lock crashes | the database frees the lock as soon as it notices that the connection is gone |

| Database | Name in the log | Where the lock is |
|---|---|---|
| PostgreSQL | `PostgreSQL advisory lock <number>` | in the database `postgres`, or in LetsDate's own if the user may not open that one |
| SQL Server | `SQL Server application lock 'ef-migrations-...'` | in the database `master`, or in LetsDate's own |
| MySQL | `MySQL named lock 'ef-migrations-...'` | on the server |

The name comes from the database and the schema, so two installations on one server do not wait for each other. SQLite has no such lock and needs none.

Lines that can appear besides those [above](#database):

| Line | Meaning |
|---|---|
| `The database migration lock (...) is still held by another node after 00:10:00; migrating without it` | the migration of the other node takes long, or it hangs. This node goes on without the lock. Look at the log of the other one |
| `The database migration lock (...) cannot be used; migrating without it. Several nodes starting together on an empty database may then fail once and recover on restart` | the database refused the lock, for example because of a right that the user does not have. Start one node alone, and the others when it is ready |
| `Releasing the database migration lock (...) failed; closing its connection frees it` | nothing to do |
| `Database migration lock acquired (...) after ...` | only at the level `Debug`: how long it waited |

A database that does not answer or refuses the login ends the start at once, before the lock, with
[`The application cannot start: ...`](Troubleshooting.md#the-application-does-not-start).

On Kubernetes, a pod may take 10 minutes to start, waiting included. That is the value `startSeconds`. Raise it before the update of a very large
database. During an update, nodes with the old version can run for a moment while the tables have the new form already, see
[Upgrade and backup](Upgrade-and-Backup.md#several-servers).

### Where everything lives

| What | Where |
|---|---|
| Messages, their numbers, delivered and read marks, unread counts, likes, passes, blocks, limits | database |
| Logins, and the keys that protect cookies | database |
| When a scheduled job last ran | database, the table `JobRun` |
| Who is online | Redis |
| Which connection is on which node | the memory of that node. Messages for others go through the backplane |
| Whose online state a browser wants to see | the connection. The browser says it again after every new connection |
| "Is typing" | nowhere |
| Messages that are not sent yet | the browser tab |
| The log | each node |

### Two nodes at the same moment

Two nodes can get requests at the same instant that do not go together. The database decides each time, never the memory of a node:

| Both at once | What happens |
|---|---|
| Two messages in one conversation | one waits for the other for a moment. Each gets its own number, without a hole |
| The same message twice | one is saved, and both requests get the same answer |
| A message and a block | whichever takes the row of the conversation first. After the block, nothing more is saved |
| Two reports of "read" | the higher number stays |
| Two people like each other, or one opens the same conversation twice | the database allows each entry once; the second request gets the one that is there |
| Two nodes begin the same run of a scheduled job | the database changes the row of the job for one of them only |

### The backplane

It is the Redis backplane of SignalR, the library for the chat. The channels in Redis begin with `<InstanceName>signalr`, so with `letsdate:signalr` as
shipped. Redis does not save what goes through them. A node that is not connected at that moment does not get it.

Two installations can share a Redis when each has an `InstanceName` of its own. With the same one, they would read each other's entries.

### Who is online

For each member, Redis has a list of open connections under `<InstanceName>presence:<member id>`. Each entry has an end time:

| | |
|---|---|
| An entry is valid | for 90 seconds |
| Each node renews the entries of its connections | every 30 seconds |
| A person counts as online | when at least one entry is still valid |
| The clock | that of Redis, so it does not matter if the clocks of the nodes differ |

A node that crashes cannot take its entries away. They end by themselves after at most 90 seconds. Until then, somebody can seem to be online who is
not.

When Redis does not answer, the application does not guess. It shows no dots.

### When Redis is away

- **At the start.** A node waits up to 5 seconds for Redis and then starts without it, with a warning that begins with `The cache does not answer`.
- **Sending.** The message is saved and answered. The node tries the push for 2 seconds at most, so the sender waits no longer than about 3 seconds.
  After a failure it leaves out pushes for 5 seconds and then tries again, so not every message waits.
- **Receiving.** The browser asks the database about every 30 seconds and gets what is missing.
- **New connections** can fail, because a node has to register them with the backplane. The browser then uses ordinary requests, says "Slow
  connection" and asks every 5 seconds.
- **Health.** `/health/ready` says `Degraded` and still answers 200. If it did not, the load balancer would take every node out, although nearly
  everything works.
- **Redis is back.** The nodes connect again by themselves, and nothing has to be restarted. The dots are back within about 30 seconds.

The messages are therefore safe with a single Redis. A second one as a reserve only makes the slow time shorter.

### When a server stops

A planned stop, for example for an update:

1. `/health/ready` answers 503 from the first moment, so that the load balancer sends nobody new. Requests that are running are finished.
2. The node closes its chat connections.
3. Each browser waits a random time up to 2 seconds and connects again. The load balancer gives it another node. The random time keeps the browsers
   from arriving all at once.
4. The browser asks for everything it missed, and sends again what had no answer.

The load balancer has to notice step 1 quickly, so let it ask every 2 seconds. Until it has noticed, it can still send a browser to the node that
stops. This browser has to try twice, which takes a few seconds more. It can happen with `Docker/compose.cluster.yaml`, where a node stops without a
wait.

In Kubernetes, the chart gives a pod 5 seconds before it begins to stop, so that the ingress controller has noticed by then (`preStop`), and 45 seconds
in all (`terminationGracePeriodSeconds`).

A crash is the same without step 1. A message was either saved or not. If it was, the browser gets the saved one back when it sends again. If not, it
is saved now.

### How many nodes

Each piece of news goes to Redis and from there to every node, also to those that have nobody to pass it to. This is no problem for a few nodes.
Before you add one, look at what is busy: another node does not help a slow database. [Planning](Planning.md#size) says what to look at.

## Sources

- [Hosting and scaling SignalR](https://learn.microsoft.com/aspnet/core/signalr/scale): why several servers need sticky sessions and a backplane
- [Redis backplane for SignalR](https://learn.microsoft.com/aspnet/core/signalr/redis-backplane): what is lost while Redis is away, the prefix, and
  the advice about the data center
- Locks: [PostgreSQL](https://www.postgresql.org/docs/current/explicit-locking.html#ADVISORY-LOCKS),
  [SQL Server](https://learn.microsoft.com/sql/relational-databases/system-stored-procedures/sp-getapplock-transact-sql),
  [MySQL](https://dev.mysql.com/doc/refman/8.4/en/locking-functions.html)
