# Settings

LetsDate starts without a single change of a setting. This page is for the moment when you want something else: another database, a mail server, larger
photos. It says how LetsDate reads its settings, and then lists every one of them with its options and its default.

All settings are in one file, `appsettings.json`. It is in the folder of the application, and in the source code it is
[`Backend/LetsDate/appsettings.json`](../Backend/LetsDate/appsettings.json). Each setting has a comment there.

- [How to change a setting](#how-to-change-a-setting)
- [How to read this page](#how-to-read-this-page)
- [`ConnectionStrings`: the database](#connectionstrings)
- [`CacheSettings`: the cache](#cachesettings)
- [`FileStorage`: photos and pictures](#filestorage)
- [`HttpSettings`: the addresses](#httpsettings)
- [`Swagger`: the description of the API](#swagger)
- [`Serilog`: the log](#serilog)
- [`UseDetailedExceptions`: details in errors](#usedetailedexceptions)
- [`EmailSettings`: the mail server](#emailsettings)
- [`PhotoSettings`: photos of the members](#photosettings)
- [`ChatSettings`: the chat](#chatsettings)
- [`SafetySettings`: reports](#safetysettings)
- [`ProfileSettings`: parts of the profile](#profilesettings)
- [`DemoData`: invented members](#demodata)
- [`SecurityHeaders`: rules for the browser](#securityheaders)
- [In detail](#in-detail)
- [Sources](#sources)

## How to change a setting

The usual way is an **environment variable**, a value with a name that a program gets when it starts. So you never touch the file of LetsDate, and an
update does not touch your values.

| Way | Where the variables go |
|---|---|
| Docker | the file `settings.env` in the folder `Docker`, one in each line. `run.sh` or `run.ps1` brings them into the container |
| Kubernetes | a copy of the file itself, and a Secret for passwords, see [the settings](Install-Kubernetes.md#step-5-the-settings-of-the-application) |
| From the source code | the variables of your terminal |

The name of a variable is the name of the setting with **two underscores for each level**. In this wiki, a colon stands between the levels:

| Setting | Variable |
|---|---|
| `EmailSettings:SmtpPort` | `EmailSettings__SmtpPort` |
| `CacheSettings:RedisCacheSettings:Configuration` | `CacheSettings__RedisCacheSettings__Configuration` |
| `HttpSettings:Urls`, the first entry of a list | `HttpSettings__Urls__0` |
| `HttpSettings:Urls`, the second entry | `HttpSettings__Urls__1` |

For example, this makes the largest photo 5 MB:

```
PhotoSettings__MaxUploadSize=5mb
```

**A change counts after a restart**, also a change in the file. With several nodes, change all of them and restart each one.

If a value is wrong, LetsDate does not start. It names every wrong setting in a line of its own, see
[Troubleshooting](Troubleshooting.md#a-setting-is-wrong).

**Passwords and keys** are marked "secret" on this page. Everybody who can read the file can read them there. Give them as an environment variable or
through the secret store of your platform.

## How to read this page

| Column | Meaning |
|---|---|
| Setting | the name, with a colon between the levels |
| Type | what to write, see the next table |
| Default | the value in the file as shipped. "Empty" is a text without a character |
| Description | what it does, and its options |

| Type | How to write it | Example |
|---|---|---|
| true or false | one of the two words | `true` |
| number | a whole number | `587` |
| choice | one of the names in the description. Upper and lower case do not matter | `Postgres` |
| size | a whole number with `b`, `kb`, `mb` or `gb`. Upper and lower case do not matter. 1 kb is 1024 bytes | `10mb` |
| time span | `days.hours:minutes:seconds`. Without days, begin with the hours | `365.00:00:00`, `12:00:00` |
| list | in the file `["one", "two"]`, as variables one for each entry | `HttpSettings__Urls__0` |

## ConnectionStrings

The database of LetsDate. [Databases and files](Databases-and-Files.md) helps to choose one.

| Setting | Type | Default | Description |
|---|---|---|---|
| `ConnectionStrings:InternalDbType` | choice | `Sqlite` | `Sqlite`: a file, for one node. `MsSql`: Microsoft SQL Server or Azure SQL. `Postgres`: PostgreSQL. `MySql`: MySQL. Several nodes need one of the last three |
| `ConnectionStrings:InternalDb` | text, secret | `Data Source=database.db` | Where the database is, and the login. A relative path of a SQLite file starts in the folder of the application |
| `ConnectionStrings:Schema` | text | empty | Only for `MsSql` and `Postgres`: the schema, a kind of folder for tables. Empty: the usual one of the database. With `Sqlite` or `MySql`, a value here stops the start |
| `ConnectionStrings:MySqlServerVersion` | text | `8.4.0` | Only for `MySql`: the version of the server |

| Type | Example for `InternalDb` |
|---|---|
| `Sqlite` | `Data Source=database.db` |
| `MsSql` | `Server=localhost,1433;Database=letsdate;User Id=user;Password=password;Encrypt=true` |
| `Postgres` | `Host=localhost;Port=5432;Database=letsdate;Username=user;Password=password` |
| `MySql` | `Server=localhost;Port=3306;Database=letsdate;User ID=user;Password=password` |

```
ConnectionStrings__InternalDbType=Postgres
ConnectionStrings__InternalDb=Host=db.example.com;Port=5432;Database=letsdate;Username=letsdate;Password=...
```

The data does not move when you change these, see [Move to another database](Command-Line.md#move-to-another-database).

## CacheSettings

The cache keeps what is needed right now. With several nodes it also carries the news of the chat from one node to the other, and has to be Redis, see
[Several servers](Several-Servers.md#cache).

| Setting | Type | Default | Description |
|---|---|---|---|
| `CacheSettings:Type` | choice | `InMemory` | `InMemory`: the memory of the application, for one node. `Redis`: a Redis server |
| `CacheSettings:InMemoryCacheSettings:MaxCacheSize` | size | `50mb` | Only for `InMemory`: the most memory for the cache. Empty: no limit |
| `CacheSettings:RedisCacheSettings:Configuration` | text, secret | empty | Required with `Redis`: the server and its options, for example `redis.example.com:6380,password=...,ssl=true` |
| `CacheSettings:RedisCacheSettings:InstanceName` | text | `letsdate:` | Only for `Redis`: the beginning of all names there. The same on every node. Two installations that share a Redis need different ones |

```
CacheSettings__Type=Redis
CacheSettings__RedisCacheSettings__Configuration=redis.example.com:6380,password=...,ssl=true
```

## FileStorage

Where the photos of the members and the pictures of the chat are. LetsDate reads only the block of the chosen type. The files do not move when you
change it. [Databases and files](Databases-and-Files.md#which-file-store-to-take) helps to choose, and says where to find each value.

| Setting | Type | Default | Description |
|---|---|---|---|
| `FileStorage:Type` | choice | `Physical` | `Physical`: a folder. `AzureBlob`, `AmazonS3`, `Minio`, `Box`, `SharePoint`, `GoogleCloudStorage`: a store in the cloud, or your own with the protocol of S3 |

**`Physical`**, a folder:

| Setting | Type | Default | Description |
|---|---|---|---|
| `FileStorage:Physical:RootPath` | text | `FileStorage` | The folder. A relative path starts in the folder of the application. Several nodes need a folder that all of them share |

**`AzureBlob`**, Azure Blob Storage:

| Setting | Type | Default | Description |
|---|---|---|---|
| `FileStorage:AzureBlob:AccountName` | text | empty | Required. The storage account |
| `FileStorage:AzureBlob:AccountKey` | text, secret | empty | Required. A key of this account |
| `FileStorage:AzureBlob:Url` | text | empty | The address of the service. Empty: `https://<AccountName>.blob.core.windows.net` |
| `FileStorage:AzureBlob:ContainerName` | text | empty | Required. The container. LetsDate creates it if it does not exist |
| `FileStorage:AzureBlob:RootPath` | text | empty | A folder in the container. Empty: the top |

**`AmazonS3`**, Amazon S3:

| Setting | Type | Default | Description |
|---|---|---|---|
| `FileStorage:AmazonS3:AccessKey` | text | empty | Required. The access key of a user who can read, write, list and delete in the bucket |
| `FileStorage:AmazonS3:SecretKey` | text, secret | empty | Required. The secret key that belongs to it |
| `FileStorage:AmazonS3:BucketName` | text | empty | Required. The bucket has to exist |
| `FileStorage:AmazonS3:BucketRegion` | text | empty | Required. The region, such as `eu-central-1` |
| `FileStorage:AmazonS3:RootPath` | text | empty | A folder in the bucket. Empty: the top |

**`Minio`**, MinIO and other servers with the protocol of S3:

| Setting | Type | Default | Description |
|---|---|---|---|
| `FileStorage:Minio:HostAndPort` | text | empty | Required. Without `https://`, for example `minio.example.com:9000` |
| `FileStorage:Minio:UseSSL` | true or false | `true` | Whether the server is reached over HTTPS |
| `FileStorage:Minio:AccessKey` | text | empty | Required. The name of the user, or an access key |
| `FileStorage:Minio:SecretKey` | text, secret | empty | Required. The password of the user, or the secret key |
| `FileStorage:Minio:BucketName` | text | empty | Required. LetsDate creates it if it does not exist |
| `FileStorage:Minio:RootPath` | text | empty | A folder in the bucket. Empty: the top |

**`Box`**, with the values from the JSON file of a Box app:

| Setting | Type | Default | Description |
|---|---|---|---|
| `FileStorage:Box:ClientId` | text | empty | Required. `boxAppSettings.clientID` |
| `FileStorage:Box:ClientSecret` | text, secret | empty | Required. `boxAppSettings.clientSecret` |
| `FileStorage:Box:EnterpriseId` | text | empty | Required. `enterpriseID` |
| `FileStorage:Box:PublicKeyId` | text | empty | Required. `boxAppSettings.appAuth.publicKeyID` |
| `FileStorage:Box:PrivateKey` | text, secret | empty | Required. `boxAppSettings.appAuth.privateKey` |
| `FileStorage:Box:Passphrase` | text, secret | empty | Required. `boxAppSettings.appAuth.passphrase` |
| `FileStorage:Box:RootFolderId` | text | `0` | Required. The number of the folder, from its address in Box. `0` is the top folder of the app |

**`SharePoint`**, SharePoint Online:

| Setting | Type | Default | Description |
|---|---|---|---|
| `FileStorage:SharePoint:SiteUrl` | text | empty | Required. The site, such as `https://example.sharepoint.com/sites/letsdate` |
| `FileStorage:SharePoint:DocumentLibraryName` | text | empty | Required. The document library, as the site shows its name |
| `FileStorage:SharePoint:TenantId` | text | empty | Required. The directory (tenant) ID of the app registration |
| `FileStorage:SharePoint:ClientId` | text | empty | Required. Its application (client) ID |
| `FileStorage:SharePoint:ClientSecret` | text, secret | empty | Required. One of its client secrets |
| `FileStorage:SharePoint:RootPath` | text | empty | A folder in the library. Empty: the top |

**`GoogleCloudStorage`**, Google Cloud Storage:

| Setting | Type | Default | Description |
|---|---|---|---|
| `FileStorage:GoogleCloudStorage:BucketName` | text | empty | Required. The bucket has to exist |
| `FileStorage:GoogleCloudStorage:ClientEmail` | text | empty | `client_email` from the key file of the service account. Empty: the login that the computer has at Google Cloud |
| `FileStorage:GoogleCloudStorage:PrivateKey` | text, secret | empty | Required with `ClientEmail`. `private_key` from the same file |
| `FileStorage:GoogleCloudStorage:ProjectId` | text | empty | `project_id` from the same file |
| `FileStorage:GoogleCloudStorage:RootPath` | text | empty | A folder in the bucket. Empty: the top |

## HttpSettings

The addresses on which LetsDate waits for requests, and which other sites may call it.

| Setting | Type | Default | Description |
|---|---|---|---|
| `HttpSettings:Urls` | list | `http://localhost:5100` | The addresses to listen on. The Docker image has `http://+:8080` |

| Address | Who can reach it |
|---|---|
| `http://localhost:5100` | only programs on the same computer |
| `http://10.0.15.16:5100` | whoever can reach this address of the computer |
| `http://+:5100` | whoever can reach the computer at any of its addresses |

An address without a port means port 80. LetsDate speaks HTTP here. A proxy in front does the HTTPS, see
[Proxies and sticky sessions](Proxies-and-Sticky-Sessions.md).

**CORS** is a rule of browsers: a page of one site may call another site only if that one allows it. The pages of LetsDate do not need it. It is for a
site of your own that calls the API of LetsDate:

| Setting | Type | Default | Description |
|---|---|---|---|
| `HttpSettings:Cors:AllowOrigins` | list | no entry | The sites that may call, such as `https://app.example.com`. `*` means all |
| `HttpSettings:Cors:AllowMethods` | list | `*` | The methods they may use, such as `GET`. `*` means all |
| `HttpSettings:Cors:AllowHeaders` | list | `*` | The headers they may send. `*` means all |
| `HttpSettings:Cors:AllowCredentials` | true or false | `false` | Whether those sites may use the login of the visitor. Has no effect when `AllowOrigins` is `*` |
| `HttpSettings:Cors:MaxAgeSeconds` | number | `3600` | How long a browser remembers the answer, in seconds. `0` counts as an hour too |

## Swagger

| Setting | Type | Default | Description |
|---|---|---|---|
| `Swagger:Enabled` | true or false | `false` | Whether `/swagger` shows a page with all addresses of the API, to read and to try. For developers. Leave it off where strangers can reach LetsDate |

## Serilog

The log, in which LetsDate writes what it does and what goes wrong. Serilog is the library that writes it. It can do more than what is here, see its
[documentation](https://github.com/serilog/serilog-settings-configuration).

| Setting | Type | Default | Description |
|---|---|---|---|
| `Serilog:MinimumLevel:Default` | choice | `Information` | How much is logged, see the next table |
| `Serilog:MinimumLevel:Override:Microsoft` | choice | `Warning` | The same for ASP.NET Core and Entity Framework. `Information` logs every request and every SQL command |
| `Serilog:MinimumLevel:Override:System` | choice | `Warning` | The same for the .NET libraries |
| `Serilog:MinimumLevel:Override:Microsoft.Extensions.Hosting.Internal.Host` | choice | `Fatal` | The same for the start and the end of the program. When the start fails, LetsDate gives the reason itself, and does not need this one |

| Level | What is logged |
|---|---|
| `Verbose` | everything, for developers |
| `Debug` | details to find a problem |
| `Information` | what the application does |
| `Warning` | something is wrong, and the application goes on |
| `Error` | something failed |
| `Fatal` | the application stops |

Each level includes the ones below it in this table.

`Serilog:WriteTo` is a list of the places where the log goes. As shipped there are two:

| Setting | Type | Default | Description |
|---|---|---|---|
| `Serilog:WriteTo:0:Name` | text | `Console` | Entry 0: the terminal, or the log of the container |
| `Serilog:WriteTo:0:Args:outputTemplate` | text | see [below](#the-lines-of-the-log) | The form of a line |
| `Serilog:WriteTo:1:Name` | text | `File` | Entry 1: a file |
| `Serilog:WriteTo:1:Args:path` | text | `Logs/log-.txt` | The file. A relative path starts in the folder of the application. The date is added before the ending. Every node needs a file of its own |
| `Serilog:WriteTo:1:Args:rollingInterval` | choice | `Day` | When a new file begins: `Infinite` (never), `Year`, `Month`, `Day`, `Hour` or `Minute` |
| `Serilog:WriteTo:1:Args:retainedFileCountLimit` | number | `31` | How many files are kept. The oldest ones are deleted |
| `Serilog:WriteTo:1:Args:outputTemplate` | text | see [below](#the-lines-of-the-log) | The form of a line |
| `Serilog:Using` | list | `Serilog.Sinks.Console`, `Serilog.Sinks.File` | The libraries that write. Do not change this |

This shows the most for one start:

```
Serilog__MinimumLevel__Default=Debug
```

## UseDetailedExceptions

| Setting | Type | Default | Description |
|---|---|---|---|
| `UseDetailedExceptions` | true or false | `false` | Whether the answer to a request that failed says why in detail. It can tell a stranger about the server, so leave it off. The details are in the log in any case |

## EmailSettings

The mail server. Without one, LetsDate sends no mail and works all the same. [Login and mail](Login-and-Mail.md) has examples for well-known providers.

| Setting | Type | Default | Description |
|---|---|---|---|
| `EmailSettings:SmtpHost` | text | empty | The server, such as `smtp.example.com`. Empty: no mail is sent |
| `EmailSettings:SmtpPort` | number, 1 to 65535 | `587` | Its port. Usually 587, or 465 for a server that is encrypted from the start |
| `EmailSettings:Encryption` | choice | `Auto` | `Auto`: `Tls` on port 465, `StartTls` on the others. Only without a user it also accepts a server that offers no encryption. `StartTls`: switches to encryption before anything is sent. `Tls`: encrypted from the start. `None`: not encrypted, only for a server in the same private network |
| `EmailSettings:SmtpUser` | text | empty | The login at the server. Empty: no login |
| `EmailSettings:SmtpPassword` | text, secret | empty | Required with `SmtpUser` |
| `EmailSettings:FromEmail` | text | empty | Required with `SmtpHost`. The address that people see as the sender |
| `EmailSettings:FromName` | text | `LetsDate` | The name next to it |

```
EmailSettings__SmtpHost=smtp.example.com
EmailSettings__SmtpUser=letsdate
EmailSettings__SmtpPassword=...
EmailSettings__FromEmail=no-reply@example.com
```

## PhotoSettings

More is on [Profile and photos](Profile-and-Photos.md).

| Setting | Type | Default | Description |
|---|---|---|---|
| `PhotoSettings:RequireApproval` | true or false | `true` | Whether a moderator has to approve a new photo before other members see it |
| `PhotoSettings:MaxPhotosPerMember` | number, 1 to 12 | `8` | The most photos of a member |
| `PhotoSettings:MaxUploadSize` | size | `10mb` | The largest file that can be uploaded. A proxy in front has to allow it too |

## ChatSettings

More is on [Chat](Chat.md) and [Chat transports](Chat-Transports.md).

| Setting | Type | Default | Description |
|---|---|---|---|
| `ChatSettings:WhoMayWrite` | choice | `Everybody` | `Everybody`: members can write to everybody whom they can see. `MutualLikes`: only members who like each other |
| `ChatSettings:MessagesPerMinute` | number, 1 to 600 | `30` | The most messages of a member in a minute |
| `ChatSettings:NewConversationsPerDay` | number, 1 to 1000 | `20` | The most new conversations that a member can start in 24 hours |
| `ChatSettings:Transports:WebSockets` | true or false | `true` | One line for both directions, the fastest way |
| `ChatSettings:Transports:ServerSentEvents` | true or false | `true` | A line from the server to the browser |
| `ChatSettings:Transports:LongPolling` | true or false | `true` | The browser asks again and again. Works behind every proxy |

A browser takes the first of the three ways that works, so leave them on. At least one has to be on. Several nodes need sticky sessions, unless
`WebSockets` is the only one.

## SafetySettings

| Setting | Type | Default | Description |
|---|---|---|---|
| `SafetySettings:KeepReportsFor` | time span, 1 to 3650 days | `180.00:00:00` | How long a settled report is kept, see [Safety](Safety.md) |

## ProfileSettings

One switch for each part of a profile that members may fill in. A part that is off is not asked and not shown. What members have entered stays in the
database.

| Setting | Type | Default | Description |
|---|---|---|---|
| `ProfileSettings:Parts:Height` | true or false | `true` | How tall somebody is |
| `ProfileSettings:Parts:Work` | true or false | `true` | What somebody does for a living |
| `ProfileSettings:Parts:Education` | true or false | `true` | The highest degree |
| `ProfileSettings:Parts:LookingFor` | true or false | `true` | What somebody hopes to find here |
| `ProfileSettings:Parts:Drinking` | true or false | `true` | Whether somebody drinks alcohol |
| `ProfileSettings:Parts:Smoking` | true or false | `true` | Whether somebody smokes |
| `ProfileSettings:Parts:Children` | true or false | `true` | Whether somebody has children or wants some |
| `ProfileSettings:Parts:Pets` | true or false | `true` | Which pets somebody has |
| `ProfileSettings:Parts:Languages` | true or false | `true` | Which languages somebody speaks |

## DemoData

| Setting | Type | Default | Description |
|---|---|---|---|
| `DemoData:Enabled` | true or false | `false` | Whether the invented members are created at the start, see [Demo data](Demo-Data.md). Works only in the environments `Development` and `Demo`. In any other, `true` stops the start, because the password of these members is public |

## SecurityHeaders

A header is a line that LetsDate sends along with each answer. These tell the browser what the pages may do. As shipped, all of them are on and set
strictly. [Security](Security.md#headers) says what each one protects from.

| Setting | Type | Default | Description |
|---|---|---|---|
| `SecurityHeaders:StrictTransportSecurity:Enabled` | true or false | `true` | Browsers use only HTTPS for this site from now on. Sent only over HTTPS |
| `SecurityHeaders:StrictTransportSecurity:MaxAge` | time span | `365.00:00:00` | How long browsers remember it |
| `SecurityHeaders:StrictTransportSecurity:IncludeSubdomains` | true or false | `false` | Whether it also holds for all subdomains |
| `SecurityHeaders:StrictTransportSecurity:Preload` | true or false | `false` | Whether browsers may add the site to their built-in lists. This takes months to undo |
| `SecurityHeaders:ContentSecurityPolicy:Enabled` | true or false | `true` | Where the pages may load things from |
| `SecurityHeaders:ContentSecurityPolicy:Value` | text | see [below](#the-content-security-policy) | The policy |
| `SecurityHeaders:Frame:Enabled` | true or false | `true` | Who may show the pages inside another page |
| `SecurityHeaders:Frame:Value` | choice | `Deny` | `Deny`: nobody. `SameOrigin`: pages of this site |
| `SecurityHeaders:ContentType:Enabled` | true or false | `true` | Browsers do not guess the type of a file |
| `SecurityHeaders:ReferrerPolicy:Enabled` | true or false | `true` | What other sites learn about the page a visitor comes from |
| `SecurityHeaders:ReferrerPolicy:Value` | text | `no-referrer` | The policy. `no-referrer`: nothing |
| `SecurityHeaders:PermissionsPolicy:Enabled` | true or false | `true` | The pages cannot use the camera, the microphone, the location and the like |

## In detail

### Which value counts

LetsDate reads its settings from several places. When a setting is in more than one, the later place in this list counts:

1. `appsettings.json`
2. `appsettings.<environment>.json`, if there is one. The source code has `appsettings.Development.json` for the computer of a developer. It switches
   Swagger on and logs more
3. environment variables
4. the command line, for example `--Swagger:Enabled=true`. LetsDate ignores a name without a value, such as `--Swagger:Enabled=`

On Kubernetes, the file is the `appsettings.json` of the chart or your own copy of it. The variables come from Secrets: `secrets.env` comes before
`secrets.envFromSecret`, and that one before the login of the built-in database. `app.extraEnv` takes no settings of this page.

In a list, each entry is a setting of its own. `HttpSettings__Urls__0` replaces the first entry and leaves a second one as it is.

### The environment

`ASPNETCORE_ENVIRONMENT` says what an installation is for. It is only an environment variable, and not a setting in the file.

| Value | Meaning |
|---|---|
| `Production` | the default |
| `Development` | the computer of a developer. The file `appsettings.Development.json` is read too |
| `Demo` | the demo. Allows `DemoData:Enabled` |

### Relative paths

`database.db`, `FileStorage` and `Logs/log-.txt` are relative paths. They start in the folder of the application, from wherever you start it. In the
Docker image they point into the data folder: `data/database.db`, `data/FileStorage` and `data/Logs/log-.txt`, which is `/app/data` in the container.

### What an update does with the file

Next to `appsettings.json` there is `appsettings.template.json` with the settings of this version. At each start LetsDate compares the two:

- A setting that is new in this version is added to your file, with its default and its comment.
- Your own values stay. So does a setting that LetsDate does not know.
- A list stays as you have it.
- If the new version expects another kind of value, for example a list where you have a text, it takes its own.
- Before it writes, LetsDate makes a copy with the time in UTC, for example `appsettings.json.backup.2026-12-28_09_30_00`.

One of these lines is in the log then:

| Line | Meaning |
|---|---|
| `appsettings.json is up to date` | nothing was missing |
| `appsettings.json was updated with new settings` | something was added |
| `appsettings.json is read-only. New settings have their defaults until the file is updated` | normal in a container. The new settings work with their defaults |
| `appsettings.json was changed during the start. This run uses the values from before the change; the next start reads and updates the file` | somebody saved the file at that moment. Start again |
| `appsettings.json was not updated: it could not be written` | the account that runs LetsDate may not write there. The start goes on |
| `appsettings.json was not updated: the new content could not be put together` | please report this. The start goes on |

From the source code, with `dotnet run`, none of this happens.

### The lines of the log

| Where | `outputTemplate` as shipped |
|---|---|
| Console | `[{Timestamp:HH:mm:ss} {Level:u3} {RequestId}] {Message:lj} {NewLine}{Exception}` |
| File | `{Timestamp:yyyy-MM-dd HH:mm:ss.fff zzz} [{Level:u3}] {RequestId} {Message:lj}{NewLine}{Exception}` |

`Level:u3` is the level in three letters, such as `INF` or `WRN`. `RequestId` is the same for all lines of one request. `zzz` is the difference to UTC.
With `Day`, the file is called like `log-20261228.txt`.

To switch the file off, take the whole entry out of `WriteTo` in `appsettings.json`. A variable can change an entry, and not remove it. If `WriteTo` is
missing altogether, LetsDate writes to the console.

### The Content-Security-Policy

As shipped:

```
default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'
```

`'self'` is LetsDate's own address. A policy with a mistake can leave you with an empty page. The browser then says in its console what it refused.

### Settings that are not in the file

| Name | Type | Default | Description |
|---|---|---|---|
| `SecurityHeaders:PermissionsPolicy:Value` | text | a list that forbids nearly everything | A policy of your own. The built-in one lets only LetsDate itself use the clipboard |
| `ASPNETCORE_ENVIRONMENT` | variable only | `Production` | See [The environment](#the-environment) |
| `ASPNETCORE_TEMP` | variable only | the temporary folder of the system | Where uploads wait until they are complete. The Docker image has `/tmp/letsdate` |
| `TMPDIR` | variable only | the one of the system | The folder for other temporary files on Linux. The Docker image has `/tmp/letsdate` |
| `TZ` | variable only | the one of the system, in a container UTC | The time zone on Linux, such as `Europe/Berlin`. It counts for the log and for [scheduled jobs](Scheduled-Jobs.md) |

`--urls` and `ASPNETCORE_URLS`, which other applications of this kind know, are not used while `HttpSettings:Urls` has an entry.

## Sources

- [Configuration in ASP.NET Core](https://learn.microsoft.com/aspnet/core/fundamentals/configuration/)
- [All options of the Redis connection](https://stackexchange.github.io/StackExchange.Redis/Configuration)
- Serilog: [settings in a file](https://github.com/serilog/serilog-settings-configuration), [the log file](https://github.com/serilog/serilog-sinks-file)
- At MDN: [Content-Security-Policy](https://developer.mozilla.org/docs/Web/HTTP/Reference/Headers/Content-Security-Policy),
  [Referrer-Policy](https://developer.mozilla.org/docs/Web/HTTP/Reference/Headers/Referrer-Policy)
- [HSTS preload list](https://hstspreload.org), to read before you set `Preload` to `true`
