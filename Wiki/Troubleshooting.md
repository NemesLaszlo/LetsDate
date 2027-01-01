# Troubleshooting

Something does not work, and you want to know why. Look into the log first, because LetsDate writes there what is wrong and usually names the setting.
Then look for the line, or for what you see, in the tables below.

- [Where the log is](#where-the-log-is)
- [The application does not start](#the-application-does-not-start)
- [Lines that are no problem](#lines-that-are-no-problem)
- [It runs, but something is missing](#it-runs-but-something-is-missing)
- [Docker](#docker)
- [Kubernetes](#kubernetes)
- [Several nodes](#several-nodes)
- [After an update or a restore](#after-an-update-or-a-restore)
- [Problems with a page of their own](#problems-with-a-page-of-their-own)
- [When you ask for help](#when-you-ask-for-help)
- [In detail](#in-detail)

## Where the log is

| Way | Command | Files |
|---|---|---|
| Docker, in the folder `Docker` | `docker compose logs --tail 100` | one for each day, in the folder `Logs` of the volume `letsdate_data` |
| Kubernetes | `kubectl logs deployment/letsdate-deployment -n letsdate-namespace` | only in the pod, and gone with it |
| From the source code | the terminal | the folder `Logs` in `Backend/LetsDate` |

On Kubernetes, `--previous` at the end shows the log of the start before, when a pod starts again and again. With several pods, the command shows only
one of them. This shows all, with the name of the pod in front of each line:

```bash
kubectl logs -l app=letsdate-pod -n letsdate-namespace --prefix --tail 100
```

A line has the time, the level in three letters, and what happened: `INF` is a note, `WRN` a warning, `ERR` an error, and `FTL` means that LetsDate
stops.

A healthy start ends with this line. The address can be another one:

```
The application is ready and listens on http://[::]:8080
```

**If the log says too little**, set `Serilog__MinimumLevel__Default` to `Debug` and start again. Set it back afterwards, because the log grows fast.

## The application does not start

LetsDate says why in one line, and then ends. The line begins with `The application cannot start:`. If several settings are wrong, there is a line for
each. When it fails very early, there is no log file yet, and the line is only in the output of the container or in the terminal.

### A setting is wrong

The line names the setting. All settings and their options are on [Settings](Settings.md).

| After `The application cannot start:` | What to do |
|---|---|
| `CacheSettings:Type is "SqlServer", but it has to be one of InMemory, Redis.` | a typing error, or a value that does not exist. The line lists those that do. Other settings with a choice say the same |
| `CacheSettings:Type is "Redis", but CacheSettings:RedisCacheSettings:Configuration is empty.` | this choice needs a second setting. The file storage says the same, for example `FileStorage:Type is "AmazonS3", but FileStorage:AmazonS3:BucketName is empty.` |
| `ConnectionStrings:InternalDbType is "Postgres", but ConnectionStrings:InternalDb still names a file of SQLite.` | enter the connection string of the database server |
| a line that ends with `which has no schemas, but ConnectionStrings:Schema is set.` | leave `Schema` empty with SQLite and MySQL |
| `HttpSettings:Urls has "localhost:5100", but an address looks like http://localhost:8080.` | write `http://` in front |
| `HttpSettings:Urls is a list, so its first value belongs to HttpSettings:Urls:0, or HttpSettings__Urls__0 as an environment variable.` | add `__0` to the name of the variable |
| a line that ends with `has to be true or false.`, `has to be a whole number.` or `has to be a length of time, such as 12:00:00 or 365.00:00:00.` | write the value in this form |
| `PhotoSettings:MaxUploadSize has to be a size with its unit, such as 500kb or 10mb.` | the unit is missing |
| `EmailSettings:SmtpHost is set, but EmailSettings:FromEmail is empty.` | a mail needs a sender |
| a line that begins with `DemoData:Enabled is true, but the environment is "Production".` | the demo members are only for trying. Set it to `false`, or use [the demo](Install-Docker.md#look-around-first-the-demo) |
| a line with `appsettings.json` and `LineNumber` | the file is not valid JSON. Often a comma or a quotation mark is missing. The number counts from 0, so look one line further down. A backslash is written twice |

### Something else is in the way

| The line contains | What to do |
|---|---|
| `Failed to connect`, or the name and the port of the database server | the server does not answer. Check the name, the port and the firewall. In a container, `localhost` is the container itself, and not the computer it runs on |
| words of the database about the user or the password | the database refuses the login. In `settings.env`, a password with `$` or `#` needs single quotes around it |
| `unable to open database file` | the folder of the SQLite file does not exist, or LetsDate may not write there |
| `Access to the path ... is denied` | a folder for the files cannot be created or written. The account that runs LetsDate needs the right to write there. In the container it is the user with the number 1654 |
| `address already in use` or `Failed to bind to address` | another program has this port, or the account may not use it. Choose another port |

If the log stops at `Migrating database`, a large update of the tables may be running, or LetsDate waits for another node, see
[Several nodes](#several-nodes). Give it time, and do not end it in the middle of the work.

## Lines that are no problem

LetsDate starts all the same with these:

| Line | Meaning |
|---|---|
| `Before you add a second node, look at these settings: ...` | a note. With one node there is nothing to do |
| `... supports a single node only: ...`, or `... needs a folder that all nodes share ...` | the same on Kubernetes, as a warning. With one pod there is nothing to do |
| `appsettings.json is read-only. New settings have their defaults until the file is updated` | normal in a container |
| `appsettings.json was updated with new settings` | a new version has added its settings to your file. A copy of the old file is next to it |
| `Error loading shared library libgssapi_krb5.so.2: No such file or directory` | the program for PostgreSQL looks for a way to log in that LetsDate does not use, and goes on without it |
| `A mail was not sent, because EmailSettings:SmtpHost is empty` | you have no mail server. If you want mails, see [Login and mail](Login-and-Mail.md) |

LetsDate also starts with the next one, but you should look at it:

| Line | What to do |
|---|---|
| `The cache does not answer, and the application starts without it. Until it is back, what needs the cache fails or is slow. Check the server in CacheSettings:RedisCacheSettings:Configuration` | Redis is away, or the address or the password is wrong. LetsDate connects by itself when Redis is back. If you correct the setting, start again |

## It runs, but something is missing

First ask LetsDate itself. This address says what answers:

```bash
curl http://localhost:5100/health/ready
```

```json
{"status":"Degraded","checks":{"database":"Healthy","cache":"Healthy","files":"Degraded"}}
```

| Answer | What to do |
|---|---|
| `Healthy` | LetsDate and its stores are fine. Look at the proxy, and at the tables below |
| `Degraded`, and `cache` is not `Healthy` | Redis does not answer. What still works is on [When something is away](Several-Servers.md#when-something-is-away) |
| `Degraded`, and `files` is not `Healthy` | the file storage does not answer. The reason is in the log |
| `Unhealthy`, and `database` is not `Healthy` | the database does not answer. The reason is in the log |
| `Unhealthy`, and `checks` is empty | LetsDate is about to stop |
| no answer at all | LetsDate does not run, or listens on another address. The last line of the start names it |

| What you see | What to do |
|---|---|
| The page opens on the server, and not on another computer | as shipped, only the computer itself can open LetsDate. This is on purpose, see [Open it for others](Install.md#open-it-for-others) |
| A changed setting has no effect | LetsDate reads settings only at the start. With Docker, run `docker compose up --detach`, because `docker compose restart` takes the old values. If the setting is in the file and in a variable, the variable counts |
| Photos are missing, and the log says `The folder for the files does not exist: ...` | the folder or the network share is not there. With a share, check that it is mounted. In a container, the folder has to be a volume |
| A large photo is refused with the status 413 | it is larger than `PhotoSettings:MaxUploadSize`, or a piece of it is larger than the proxy allows, see [Proxies](Proxies-and-Sticky-Sessions.md#faults-and-what-they-look-like) |
| The browser shows an empty page after a change of `SecurityHeaders:ContentSecurityPolicy:Value` | the policy forbids a part of the page. The console of the browser says which. F12 opens it |
| The browser goes to `https://` by itself, and nothing is there | it remembers `Strict-Transport-Security` from an earlier visit over HTTPS. Set up HTTPS again, or delete this address from the memory of the browser |
| The log says `A change is stored, but what follows it failed. ...` | if it comes often, look at Redis and at the file storage |
| The log says `The upload ... failed, and its rest could not be deleted. ...` | the file storage was away for a moment. An unused file may be left there |

## Docker

These sentences come from the scripts `run.sh` and `run.ps1`:

| What you see | What to do |
|---|---|
| `Docker with Compose is not installed.` | install it, or only the Compose plugin if you have Docker already |
| `Docker does not answer. Start Docker, and check that you may use it: docker info` | start Docker Desktop, or `sudo systemctl start docker`. On Linux, only root and the group `docker` may use it |
| `Backend/submodules/CommonLibraries is empty.` | run `git submodule update --init` in the folder `LetsDate` |
| `The image was not built. The reason is above. Nothing was started or changed.` | often a download that failed. Run it again |
| `LetsDate does not answer. The end of its log is above.` | the reason is in these lines, see [The application does not start](#the-application-does-not-start). Docker starts it again and again until you run the command that the script shows |
| the port is already in use | another program has 5100. Choose [another port](Install-Docker.md#change-a-setting) |

## Kubernetes

A **pod** is one running server of LetsDate. On its way to `Running` it goes through states, and the state says where to look:

![The states of a pod from Pending to Running 1/1, and the command that helps at each of them](diagrams/kubernetes-pod-states.png)

*From left to right is the way of a pod that starts. Below is the command for the one where it stopped.*

These are the commands. The first one shows the states. The second one is about Kubernetes, and the reason is in its last lines, under `Events`. The
third one is the log of LetsDate:

```bash
kubectl get pods -n letsdate-namespace
kubectl describe pods -l app=letsdate-pod -n letsdate-namespace
kubectl logs deployment/letsdate-deployment -n letsdate-namespace
```

| What you see | What to do |
|---|---|
| `The chart refuses these values:` | nothing was changed. Below it is a line for each problem, with what to set instead |
| `ErrImageNeverPull` | the image is not in the cluster. [Load it](Install-Kubernetes.md#quick-start), or write the name with your registry into `app.image` |
| `ImagePullBackOff` | the cluster cannot get an image from the registry: a wrong name or tag, or a missing login, see `global.imagePullSecrets` |
| `0/1 nodes are available: 1 Insufficient memory` (or `cpu`) under `Events` | no node has enough room. Make the cluster larger, or lower the `requests` in `app.resources` |
| a pod stays `Pending` | often there is no storage for the volume. `kubectl get storageclass` shows what the cluster has. The values are `app.fileStorage.persistence.storageClass` and `internalDatabase.persistence.storageClass` |
| `letsdate-deployment` stays at `Init:0/2` | it waits for the database. Look at the pod of the database: `kubectl logs deployment/db-deployment -n letsdate-namespace` |
| `PostgreSQL is running but refused the login` in `kubectl logs deployment/letsdate-deployment -c wait-for-db -n letsdate-namespace` | the password in the values is not the one that the database was created with, see [the built-in PostgreSQL](Install-Kubernetes.md#the-built-in-postgresql) |
| `Permission denied` in the log of the database | your storage does not give the volume to PostgreSQL. Set `internalDatabase.fixDataPermissions: true` |
| `database files are incompatible with server` in the log of the database | the image has another major version than the data, see [Update the built-in PostgreSQL](Install-Kubernetes.md#update-the-built-in-postgresql) |
| `Read-only file system` or `Access to the path ... is denied` in the log of LetsDate | a path in `my-appsettings.json` is not below `data/` |
| the pod is `Running` and does not become ready | `/health/ready` does not say yes. Often the database does not answer |
| the pod is started again after 10 minutes, in the middle of `Migrating database` | the update of the tables takes longer than `app.startSeconds`. Raise this value |
| a pod is started again and again, and `kubectl describe` shows `OOMKilled` | it needed more memory than its limit. Raise `app.resources.limits.memory` |
| uploads stop with `413` | a proxy allows too little in one request. LetsDate needs 50 MB, see [the proxy](Proxies-and-Sticky-Sessions.md#kubernetes) |
| after an update, the old version still runs | the tag was the same as before |
| after `helm upgrade`, your settings are gone | the command needs `--values my-values.yaml` and `--set-file appSettings=my-appsettings.json` each time |
| after a change in a Secret, nothing is different | run `kubectl rollout restart deployment/letsdate-deployment -n letsdate-namespace` |
| `The volume claim postgres-data-claim of the built-in database is there, but not the Secret` | see [Keeping the data](Install-Kubernetes.md#keeping-the-data) |
| `This upgrade would delete ...` | see [Keeping the data](Install-Kubernetes.md#keeping-the-data) |
| `conflict occurred while applying object` | somebody changed a value by hand, for example with `kubectl scale` or `kubectl edit`, and Helm 4 noticed. The message names the field. Write the value that you want into `my-values.yaml`, and run the same `helm upgrade` with `--force-conflicts` in addition |
| `spec is immutable after creation` for a PersistentVolumeClaim | Kubernetes does not change the class of a volume, and does not make it smaller. Write the old values into `my-values.yaml` again. **Do not delete the claim**, because the data is in it |
| `cannot patch resource "namespaces"` | with Helm 4, each upgrade also sends the namespace, and you may not change it. Add `--server-side=false` to the command. Helm remembers it for the next ones |

Some of the lines behind `The chart refuses these values:`

| The line begins with | Why |
|---|---|
| `app.replicationFactor is 2, but ...` | the servers would not share something, see [Several servers](Several-Servers.md#kubernetes) |
| `appsettings.json selects Sqlite, but app.fileStorage.persistence is off` | the database would be gone at every restart |
| `internalDatabase.skipDeployment is true, but there is no connection string` | LetsDate would not find its database |
| `cacheSystem.skipDeployment is true, but appsettings.json still uses the built-in Redis` | nobody would answer at this address |
| `advanced.ingress.enabled is true, but HttpSettings.PublicUrl in appsettings.json is empty` | LetsDate has to know its address |
| `advanced.ingress.enabled is true, but HttpSettings.TrustedProxies in appsettings.json is empty` | all visitors would look like one, and wrong passwords of one would lock out the others |
| `EmailSettings.SmtpHost is set in appsettings.json, but HttpSettings.PublicUrl is empty` | the links in the mails begin with it |
| `app.extraEnv sets ..., which is a setting of the application` | it belongs into `my-appsettings.json`, or into a Secret when it is a password |
| `advanced.gateway.enabled is true, but the Gateway API is not installed in this cluster` | the cluster does not know this kind of object |

## Several nodes

| What you see | What to do |
|---|---|
| Messages reach the other person up to half a minute late, and the dots are wrong | the nodes do not hear each other. `CacheSettings:Type` has to be `Redis` on all of them, with the same server and the same `InstanceName` |
| The chat connects again and again, or there are answers with 404 below `/hubs/chat` | sticky sessions are missing in the load balancer, or the lines for your ingress controller. See [Proxies and sticky sessions](Proxies-and-Sticky-Sessions.md#when-you-need-them) |
| Photos are there on one visit and missing on the next | the nodes have different file storages. With `Physical`, the folder has to be a share |
| Members or messages are there on one visit and missing on the next | the nodes have different databases, for example a file of SQLite each |
| A rule, such as the number of messages in a minute, differs from visit to visit | the nodes have different settings, or one was not restarted |
| `Another node is migrating the database; waiting up to 00:10:00 for its migration lock (...)` | normal at an update. The node goes on when the other one is ready |
| `The database migration lock (...) is still held by another node after 00:10:00; migrating without it` | look at the log of the other node. Its update takes very long, or it hangs. All lines about the lock are under [The migration lock](Several-Servers.md#the-migration-lock) |

## After an update or a restore

| What you see | What to do |
|---|---|
| After an update, `run.sh` or `run.ps1` stops with `LetsDate does not answer` | the reason is above this line. Correct it and run the same command again. The old version is replaced already, so if you cannot correct it, [go back](Upgrade-and-Backup.md#go-back-to-a-backup) |
| The build names missing types | `git submodule update --init` was left out |
| `unable to open database file` after going back | the files belong to another user. They have to belong to the number 1654, the user of LetsDate in the container |
| `database disk image is malformed` | the copy was made while LetsDate was running, or an old file with the ending `-wal` was left next to it. Take the backup again, into an empty folder |
| `Removed a stale SQLite migration lock left by an earlier start that did not finish migrating; migrating now` | the last start was ended in the middle of its work on the tables. LetsDate goes on by itself. If it fails now, take the backup |
| The form for the first administrator shows up after going back | LetsDate has an empty database. Stop it, and check whether `database.db` is directly in the data folder |

## Problems with a page of their own

- [The proxy](Proxies-and-Sticky-Sessions.md#faults-and-what-they-look-like): WebSockets, slow connections, 403 and 413
- [Mail](Login-and-Mail.md#what-usually-goes-wrong-with-mail)
- [No administrator is left](Command-Line.md#when-no-administrator-is-left)

## When you ask for help

Problems with LetsDate belong into the [issues on GitHub](https://github.com/NemesLaszlo/LetsDate/issues). Everybody can read them. Write down:

1. what you did, what you expected, and what happened instead,
2. the version, from the line `LetsDate ... starts on ...`,
3. how it runs: Docker or Kubernetes, one node or several, and which database, cache and file storage,
4. the lines of the log from that moment.

**Read the lines before you send them.** Take out names, addresses and everything about members. Never send `settings.env`, a Secret or a connection
string.

## In detail

### What a request writes into the log

| Line | Level |
|---|---|
| `Request starting on <method> <address>` | `INF` |
| `Request finished successfully` | `INF` |
| `Request was canceled by the caller` | `INF`. The browser was closed, or went to another page |
| `Request failed with status <number>: <message>` | `WRN`. The caller asked for something that is not possible or not allowed |
| `Request failed with status <number>`, with the details below | `ERR` |
| `Request failed: unhandled exception`, with the details below | `ERR`. LetsDate did not expect this. Please report it |

All lines of one request have the same id after the level. The answer to a failed request has this id too, so you can find its lines. At the level
`Debug`, the headers of each request are in the log as well.

### The answer to a failed request

Every error of the API has the same form. `error` is one of a fixed list, so a program can go by it:

```json
{"requestId":"...","error":"NotFound","message":"There is nothing at this address.","details":null}
```

For an error that LetsDate did not expect, the message is only `Something went wrong.`, and the reason is in the log. With
[`UseDetailedExceptions`](Settings.md#usedetailedexceptions), it is in `details` too. That is for a test installation.

### Exit codes

A program leaves a number when it ends. LetsDate leaves 0 when it was stopped or a command did its work, and 1 when it could not start or a command
failed. Docker and Kubernetes start it again, so a wrong setting shows up as a container that starts again and again.
