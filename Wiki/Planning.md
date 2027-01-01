# Planning

LetsDate starts without a decision. It brings a database and a place for the photos, and for a try or a small group of people this is enough. If more
people will use it, spend a quarter of an hour on this page first. Some things are easy to choose now and more work to change later.

- [The short answer](#the-short-answer)
- [Docker or Kubernetes](#docker-or-kubernetes)
- [One node or several](#one-node-or-several)
- [Database](#database)
- [Cache](#cache)
- [Files](#files)
- [Address, HTTPS and the proxy](#address-https-and-the-proxy)
- [Mail and login](#mail-and-login)
- [Size](#size)
- [What is hard to change later](#what-is-hard-to-change-later)
- [Checklist](#checklist)
- [In detail](#in-detail)
- [Sources](#sources)

## The short answer

| Your situation | Way | Database | Cache | Files |
|---|---|---|---|---|
| You want to try it | [the demo](Install-Docker.md#look-around-first-the-demo) with Docker | SQLite | InMemory | a folder |
| One server, and it may be away for some minutes now and then | Docker | SQLite, or a database server that you have already | InMemory | a folder |
| One server, and somebody looks after a database server | Docker | PostgreSQL, SQL Server or MySQL | InMemory | a folder or a cloud store |
| It must go on when a server breaks | Kubernetes, or Docker on several servers | PostgreSQL, SQL Server or MySQL | Redis | a cloud store or a shared folder |

The first two need no setting for the database, the cache and the files. This is how LetsDate is shipped.

## Docker or Kubernetes

**Docker** runs LetsDate on one computer with one command. **Kubernetes** runs it on a group of computers and replaces what breaks. Take it if you
have a cluster and somebody who knows it. Do not set one up only for LetsDate. [Which way to take](Install.md#which-way-to-take) compares them.

You can move from one to the other later. The data is the same.

## One node or several

A **node** is one running LetsDate. A **single-node** installation has one, a **multi-node** installation has more than one behind a load balancer.

| | Single-node | Multi-node |
|---|---|---|
| When the node stops | LetsDate is away until it is back | the others go on |
| An update | away for a moment | without a break on Kubernetes |
| You need | one computer | at least two, a load balancer with sticky sessions, a database server, Redis, and a file storage that all reach |
| Work for you | little | more. There are more parts that can break |

Several nodes do not help when the only database server breaks. If LetsDate must never be away, the database needs a second server too.

If you are not sure, begin with one node. You can add another one later, see [Set it up](Several-Servers.md#set-it-up). If you expect to, take a
database server from the start. That saves you the move.

## Database

| | Take it when | Keep in mind |
|---|---|---|
| **SQLite** (default) | you have one node | a file, nothing to install. It has to be on a disk of the computer. On a network share it breaks sooner or later |
| **PostgreSQL** | you want several nodes, or have no database server yet | free |
| **SQL Server** or Azure SQL | you have it already | |
| **MySQL** | you have it already | the character set has to be `utf8mb4`, because of emojis |

Ask whoever looks after the server for an empty database, and for a user who may create and change tables in it. If this user may not change tables,
somebody else has to run the SQL of each update. [Databases and files](Databases-and-Files.md#set-up-a-database-server) has the steps.

## Cache

There is one question: how many nodes do you have?

- One node: `InMemory`. There is nothing to install.
- Several nodes: `Redis`. It holds nothing that must last, so it needs no backup, and a small one is enough. Put it close to the nodes.

## Files

Photos and the pictures of the chat are never in the database.

| | Take it when |
|---|---|
| A folder (`Physical`, default) | you have one node. Put it on a disk that has room to grow, and into your backup |
| A folder on a network share | you have several nodes and a share that all of them can open |
| `AmazonS3`, `AzureBlob`, `GoogleCloudStorage` | you use this cloud already, or do not want to look after disks |
| `Minio` | you want the same on your own server |
| `Box`, `SharePoint` | you have nothing else. They are made for working together on documents, and colleagues with enough rights could see the photos |

## Address, HTTPS and the proxy

People reach LetsDate through a **proxy**, a web server that stands in front of it and has the certificate for HTTPS. You need:

- **A name of its own**, such as `letsdate.example.com`. An address with a path, such as `example.com/letsdate`, does not work.
- **A certificate** for this name, and somebody or something that renews it.
- **A proxy that can do what the chat needs**: WebSockets, at least 100 seconds without data, and no buffering. With several nodes also sticky sessions.
  nginx, Traefik and HAProxy can do all of this, and [Proxies and sticky sessions](Proxies-and-Sticky-Sessions.md) has the settings. IIS can do it for
  one node.
- **A closed port.** Only the proxy may reach LetsDate itself.

Is there a second proxy in your company, in front of yours? It needs the same settings, so ask early.

## Mail and login

| Question | What depends on it |
|---|---|
| Is there a mail server that LetsDate may use? | Without one, nobody can reset a password by themselves |
| How do people sign in? | With a name and a password, or with an account that they have already. The second one needs a registration at the provider, and that needs your final address |
| Who may come in? | Everybody who can open the page can create an account, unless you change that |

[Login and mail](Login-and-Mail.md) has the choices and the steps.

## Size

Nobody has measured yet how many members one node can serve, so there is no number here. These are the values to begin with:

| | Begin with | Why |
|---|---|---|
| Processor | 2 cores | most requests are small. Photos take the most work |
| Memory | 1 GB for each node | the chart for Kubernetes keeps 256 MB free for a pod and allows 1 GB |
| Disk for the database | 10 GB, on an SSD | it holds texts only |
| Disk for the files | from the number of members, see [How the files grow](#how-the-files-grow) | this is what grows most |
| Disk for the log | 1 GB | 31 days are kept. How much a day needs depends on the visits |

Building the image takes more memory and disk than running it. That can be done on another computer, if you have a registry for images.

Look at these after a week, and then now and then:

| When this is high | Do this |
|---|---|
| the processor of the node | give it more cores, or add a node |
| the processor or the disk of the database server | help the database. Another node of LetsDate would only ask it more |
| the memory of the node | raise the limit. Look also at `CacheSettings:InMemoryCacheSettings:MaxCacheSize` |
| the disk with the files | make it larger, or move the files to a cloud store |

## What is hard to change later

| What | How hard |
|---|---|
| The kind of database | LetsDate is off during the move, and one command copies the data, see [Move to another database](Command-Line.md#move-to-another-database) |
| The place of the files | you copy them yourself, with LetsDate off, see [Move the files](Databases-and-Files.md#move-the-files-to-another-store) |
| The address | links in mails that are out lead to the old one, browsers ask people to sign in again, and a login provider needs the new address |
| On Kubernetes, `storageClass` and `accessMode` of the volumes | a volume keeps them for good. You would need a new volume and a copy. If you may want several nodes with a shared volume, take `ReadWriteMany` now |
| `StrictTransportSecurity:Preload` | takes months to undo, so leave it off until you are sure |

The number of nodes, the cache, the mail server, the limits and everything else on [Settings](Settings.md) are a new value and a restart.

## Checklist

Before the installation, you should know:

1. Docker or Kubernetes, and on which computer.
2. One node or several.
3. The database, and with a server its address, the name of the database, a user and a password.
4. With several nodes: the address of Redis.
5. The place of the files, and how much room there is.
6. The name of LetsDate, the certificate, and who looks after the proxy.
7. The mail server and the address of the sender, or the decision to do without.
8. Who becomes the first administrator, and who looks at photos and reports.
9. Where the [backup](Upgrade-and-Backup.md) goes, and who tries whether it works.

Then go on with [Install LetsDate](Install.md).

## In detail

### What has to reach what

For a firewall. The ports are the usual ones, and yours can be others:

| From | To | Port |
|---|---|---|
| the browsers | the proxy | 443 |
| the proxy | each node | 5100 with Docker, 8080 inside a cluster |
| each node | the database server | 5432 PostgreSQL, 1433 SQL Server, 3306 MySQL |
| each node | Redis | 6379, or 6380 with encryption |
| each node | a cloud store, a login provider | 443 |
| each node | the mail server | 587 or 465 |
| the computer that builds the image | the internet | 443 |

The nodes do not talk to each other. To run, LetsDate needs nothing from the internet, unless one of the services above is there.

### Connections to the database

Each node keeps connections to the database open and uses them again. As the libraries for PostgreSQL, SQL Server and MySQL are set, a node opens up
to 100 when it is busy. PostgreSQL itself usually allows 100 in all, for everybody. So with several nodes, or with other programs on the same server,
give each node a part of them in the connection string:

```
ConnectionStrings__InternalDb=Host=db.example.com;Database=letsdate;Username=letsdate;Password=...;Maximum Pool Size=40
```

For SQL Server the word is `Max Pool Size`. During an update on Kubernetes there is one node more for a moment, so leave room for it.

### How the files grow

LetsDate does not keep the file that somebody uploads. It stores the picture in three sizes, at most 1080, 480 and 96 pixels wide. A member can have up
to 8 photos as shipped, `PhotoSettings:MaxPhotosPerMember`. Pictures in the chat are stored in two sizes, and there is no limit for all of them
together.

How large this is depends on the pictures. Look at the folder when the first hundred members are there, and calculate from that.

## Sources

- The number of connections: [PostgreSQL](https://www.postgresql.org/docs/current/runtime-config-connection.html), and the libraries for
  [PostgreSQL](https://www.npgsql.org/doc/connection-string-parameters.html),
  [SQL Server](https://learn.microsoft.com/dotnet/api/microsoft.data.sqlclient.sqlconnection.connectionstring) and
  [MySQL](https://mysqlconnector.net/connection-options/)
- [Appropriate uses for SQLite](https://www.sqlite.org/whentouse.html), and why it does not belong on a network share
