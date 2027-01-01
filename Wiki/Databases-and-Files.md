# Databases and files

LetsDate keeps its data in two places. Texts, accounts and messages are in a database. Photos and the pictures of the chat are in a file store. As
shipped, the first is one file and the second is one folder, so there is nothing to set up. This page says what else you can take, and how.

- [What LetsDate talks to](#what-letsdate-talks-to)
- [What is stored where](#what-is-stored-where)
- [Which database to take](#which-database-to-take)
- [Settings of the database](#settings-of-the-database)
- [Set up a database server](#set-up-a-database-server)
- [Which file store to take](#which-file-store-to-take)
- [A folder or a network share](#a-folder-or-a-network-share)
- [A store in the cloud](#a-store-in-the-cloud)
- [Check that it works](#check-that-it-works)
- [Move the files to another store](#move-the-files-to-another-store)
- [Who gets a photo](#who-gets-a-photo)
- [In detail](#in-detail)

## What LetsDate talks to

![The parts of LetsDate, and the browser, database, file store, mail server and others that it talks to](diagrams/parts.png)

LetsDate is one program. It gives the browser the pages, answers its requests and carries the chat. The boxes at the bottom are other programs. Only
the database and the file store are always needed, and both can be on the same computer without a server of their own.

## What is stored where

| What | Where | As shipped |
|---|---|---|
| Accounts, profiles, likes, messages, reports, the audit, and settings that were changed on the page | database | SQLite, the file `database.db` |
| Photos, pictures of the chat, the logo | file store | the folder `FileStorage` |
| Who is online, and copies that make reading faster | cache | the memory of the program |
| Your settings | `appsettings.json` or environment variables | the values in the file |

In a container, the file and the folder are in the volume `/app/data`, see [Where everything is](Install.md#where-everything-is). How to make a copy of all
this is on [Upgrade and backup](Upgrade-and-Backup.md).

## Which database to take

| | Take it when |
|---|---|
| **SQLite** (default) | LetsDate runs on one server. The database is one file, and nothing has to be installed |
| **PostgreSQL** | you want several servers, or have no database server yet and want one. It is free |
| **SQL Server** or Azure SQL | you have it already |
| **MySQL** | you have it already |

You can begin with SQLite and [move later](Command-Line.md#move-to-another-database).

Keep the SQLite file on a disk of the computer. On a network share it breaks sooner or later.

## Settings of the database

| Setting | Type | Default | Description |
|---|---|---|---|
| `ConnectionStrings:InternalDbType` | choice | `Sqlite` | `Sqlite`, `MsSql`, `Postgres` or `MySql` |
| `ConnectionStrings:InternalDb` | text | `Data Source=database.db` | Where the database is, and the login. A secret, because the password is in it |
| `ConnectionStrings:Schema` | text | empty | Only PostgreSQL and SQL Server: the schema, a kind of folder for tables. Empty: the usual one, `public` or `dbo` |
| `ConnectionStrings:MySqlServerVersion` | text | `8.4.0` | Only MySQL: the version of the server |

The connection string looks different for each type:

| Type | Connection string |
|---|---|
| `Sqlite` | `Data Source=database.db`. A relative path starts at the folder of LetsDate, in a container `/app` |
| `Postgres` | `Host=localhost;Port=5432;Database=letsdate;Username=...;Password=...` |
| `MsSql` | `Server=localhost,1433;Database=letsdate;User Id=...;Password=...` |
| `MySql` | `Server=localhost;Port=3306;Database=letsdate;User ID=...;Password=...` |

As environment variables:

```
ConnectionStrings__InternalDbType=Postgres
ConnectionStrings__InternalDb=Host=db.example.com;Port=5432;Database=letsdate;Username=letsdate;Password=...
```

They apply after a restart. The data does not move by itself when you change them.

## Set up a database server

Do this yourself, or ask whoever looks after the server:

1. Create an empty database, for example `letsdate`. For MySQL, with the character set `utf8mb4`, otherwise it cannot store an emoji.
2. Create a user for LetsDate only, who may read, write, and create and change tables in this database.
3. Let the computer with LetsDate reach the server, and no others. The messages of all members are in there.
4. Enter the settings and start LetsDate. It creates its tables.

If the user may not create tables, let somebody else run the SQL that
[`database migrations script`](Command-Line.md#sql-for-somebody-else) shows.

## Which file store to take

| `FileStorage:Type` | Take it when |
|---|---|
| `Physical` (default) | LetsDate runs on one server, or on several that share a folder |
| `AmazonS3` | you use Amazon Web Services |
| `AzureBlob` | you use Microsoft Azure |
| `Minio` | you run MinIO yourself, or another store that speaks the protocol of S3 |
| `GoogleCloudStorage` | you use Google Cloud |
| `Box` | you have Box already |
| `SharePoint` | you have SharePoint Online already |

If you do not know, stay with the folder. Box and SharePoint are made for people who work together on documents. For the photos of a dating site, one
of the others fits better, because in Box and SharePoint colleagues with enough rights could open the folder.

All settings begin with `FileStorage:` and apply after a restart. LetsDate reads only the block of the chosen type.

## A folder or a network share

| Setting | Default | Description |
|---|---|---|
| `FileStorage:Type` | `Physical` | |
| `FileStorage:Physical:RootPath` | `FileStorage` | The folder. A relative path starts at the folder of LetsDate. In a container, the default is `data/FileStorage` |

```
FileStorage__Physical__RootPath=/mnt/letsdate
```

A network share works for the files, for example `\\server\share\letsdate` on Windows. The account that runs LetsDate needs the right to read, write
and delete there, and nobody else needs any. In a container, the folder has to be a volume. Otherwise the files are gone with the container.

## A store in the cloud

Every value marked "secret" is better given as an environment variable or through the secret store of your platform. `RootPath` is always optional. It
is a folder in the store, such as `letsdate/files`, and empty means the top.

**Keep the store private.** Browsers never go there. LetsDate reads the file and passes it on.

### Amazon S3

Create a bucket, and a user who may read, write, list and delete in it.

| Setting | Required | Where to find it |
|---|---|---|
| `FileStorage:AmazonS3:AccessKey` | yes | AWS console > IAM > Users > the user > Security credentials > Create access key |
| `FileStorage:AmazonS3:SecretKey` | yes, secret | On the last page after "Create access key". It is shown only once |
| `FileStorage:AmazonS3:BucketName` | yes | AWS console > S3. The bucket has to exist |
| `FileStorage:AmazonS3:BucketRegion` | yes | In the same list, for example `eu-central-1` |
| `FileStorage:AmazonS3:RootPath` | no | |

```
FileStorage__Type=AmazonS3
FileStorage__AmazonS3__AccessKey=...
FileStorage__AmazonS3__SecretKey=...
FileStorage__AmazonS3__BucketName=letsdate
FileStorage__AmazonS3__BucketRegion=eu-central-1
```

### Azure Blob Storage

| Setting | Required | Where to find it |
|---|---|---|
| `FileStorage:AzureBlob:AccountName` | yes | Azure portal > the storage account > Security + networking > Access keys |
| `FileStorage:AzureBlob:AccountKey` | yes, secret | On the same page: Show keys, then Key under key1 |
| `FileStorage:AzureBlob:ContainerName` | yes | Azure portal > the storage account > Data storage > Containers. It is created if it does not exist |
| `FileStorage:AzureBlob:Url` | no | Only when the address is not `https://<AccountName>.blob.core.windows.net` |
| `FileStorage:AzureBlob:RootPath` | no | |

### MinIO and others with the protocol of S3

| Setting | Required | Description |
|---|---|---|
| `FileStorage:Minio:HostAndPort` | yes | Host and port without `https://`, for example `minio.example.com:9000`. Not those of the console |
| `FileStorage:Minio:UseSSL` | no | `true` by default. `false` only for a server in the same private network |
| `FileStorage:Minio:AccessKey` | yes | The name of a user, or an access key |
| `FileStorage:Minio:SecretKey` | yes, secret | The password of the user, or the secret key |
| `FileStorage:Minio:BucketName` | yes | It is created if it does not exist |
| `FileStorage:Minio:RootPath` | no | |

### Google Cloud Storage

Give a service account the role "Storage Object Admin" on the bucket.

| Setting | Required | Description |
|---|---|---|
| `FileStorage:GoogleCloudStorage:BucketName` | yes | The bucket has to exist |
| `FileStorage:GoogleCloudStorage:ClientEmail` | no | `client_email` in the key file of the service account. Empty: the login that the computer has at Google Cloud |
| `FileStorage:GoogleCloudStorage:PrivateKey` | with `ClientEmail`, secret | `private_key` in the same file, with its `\n` |
| `FileStorage:GoogleCloudStorage:ProjectId` | no | `project_id` in the same file |
| `FileStorage:GoogleCloudStorage:RootPath` | no | |

The key file comes from Google Cloud console > IAM & Admin > Service Accounts > the account > Keys > Add key > Create new key > JSON.

### Box

You need a "Platform App" with server authentication (JWT), and an administrator of your Box has to authorize it. Box Developer Console > the app >
Configuration > Add and Manage Public Keys > Generate a Public/Private Keypair downloads a file with the values.

| Setting | Required | In that file |
|---|---|---|
| `FileStorage:Box:ClientId` | yes | `boxAppSettings.clientID` |
| `FileStorage:Box:ClientSecret` | yes, secret | `boxAppSettings.clientSecret` |
| `FileStorage:Box:EnterpriseId` | yes | `enterpriseID` |
| `FileStorage:Box:PublicKeyId` | yes | `boxAppSettings.appAuth.publicKeyID` |
| `FileStorage:Box:PrivateKey` | yes, secret | `boxAppSettings.appAuth.privateKey`, with its `\n` |
| `FileStorage:Box:Passphrase` | yes, secret | `boxAppSettings.appAuth.passphrase` |
| `FileStorage:Box:RootFolderId` | no | Not in the file. The number at the end of the address when the folder is open in Box. The service account of the app needs access to it. `0` by default, the top folder of that account, which people do not see |

### SharePoint Online

You need an app registration in the Microsoft Entra admin center with the application permission `Sites.ReadWrite.All` of Microsoft Graph, and the
consent of an administrator. This permission is for all sites of the organization, so ask before you choose this store.

| Setting | Required | Where to find it |
|---|---|---|
| `FileStorage:SharePoint:SiteUrl` | yes | The address of the site, for example `https://example.sharepoint.com/sites/letsdate` |
| `FileStorage:SharePoint:DocumentLibraryName` | yes | The name of the library as the site shows it, for example `Documents` |
| `FileStorage:SharePoint:TenantId` | yes | App registrations > the app > Overview > Directory (tenant) ID |
| `FileStorage:SharePoint:ClientId` | yes | On the same page: Application (client) ID |
| `FileStorage:SharePoint:ClientSecret` | yes, secret | Certificates & secrets > New client secret, the column "Value". It ends on the day you choose there |
| `FileStorage:SharePoint:RootPath` | no | |

## Check that it works

1. Open `/health/ready` behind your address, see [Check that it works](Install.md#check-that-it-works). It names the database and the file store.
2. The page Administration > Status says the same in the browser, with the kind of both.
3. Add a photo to your profile and load the page again.
4. Look into the store. There is a folder `photos`, and in it one for you, named by an id.

When a required value is missing, the start stops and names it. When the database or the store refuses LetsDate, the reason is in the log.

## Move the files to another store

The files do not move when you change the type.

1. Stop LetsDate.
2. Copy all files to the new place with the same folders and names. Each provider has a tool for this.
3. Change the settings and start LetsDate.
4. Look at a few photos, and at a picture in the chat, before you delete the old ones.

## Who gets a photo

![LetsDate asks the database who may see a photo, reads it from the file store and passes it on](diagrams/photo-access.png)

A browser never gets an address of the store. It asks LetsDate, and LetsDate decides again for each picture. So a photo is closed at once when
somebody is blocked or suspended, also for a person who has kept its address.

The answer for somebody who is blocked is the same as for a photo that does not exist. Whoever asks cannot tell the difference.

The pictures of the chat work the same way, with one question: is this person one of the two in the conversation? A moderator gets such a picture only
from a report about it. What each person sees is on [Privacy](Privacy.md#who-sees-what), and what happens to a photo before it is stored is on
[Profile and photos](Profile-and-Photos.md#what-happens-to-a-photo).

## In detail

### The tables

![The tables of LetsDate and how they belong together](diagrams/data-model.png)

The fork of a line is at the side that can have many: a member has many photos, and a photo belongs to one member. Two lines to one table mean two
people, for example who likes and who is liked. The names are those in the source code.

| Table | Holds |
|---|---|
| `Member` | the profile: name to show, birth date, gender, town, country, "About me", the short facts, the main photo, when the person was last active, and whether they are suspended and why |
| `Photo` | place in the order, state, reason of a rejection, who decided and when. The picture is in the file store |
| `Question`, `Interest` | what members can choose from. A row is switched off and never deleted, because profiles use it |
| `MemberAnswer`, `MemberInterest` | what a member chose. An answer keeps the wording of the question from the time it was given |
| `MemberLike`, `MemberPass`, `MemberBlock` | who, whom and when |
| `Conversation` | the two people, and the number of the last message |
| `ConversationMember` | for each of the two: up to which message everything has arrived and was read, and how many are unread |
| `Message` | text or picture, its number in the conversation, the sender, and who has deleted it for themselves |
| `Report` | what was reported, why, a copy of the reported text, whether it is open, and how it ended |
| `FileCleanup` | folders in the file store that have to be deleted |
| `JobRun` | when a server last took each job |

The library for accounts adds `Account`, `AccountLogin`, `AccountPermission`, `AccountSession`, `AccountToken`, `AccountState`, `AccountProtectionKey`
and `AccountAttempt`. The one for administration adds `AuditEntries`, `ApiErrors` and `StoredSettings`.

A member has the id of the account. An account without a row in `Member` is somebody who has no profile, for example an administrator who only looks
after LetsDate. What happens to each table when somebody deletes the account is on [Privacy](Privacy.md#deletion-table-by-table).

### The same on four databases

SQLite, PostgreSQL, SQL Server and MySQL behave differently in small things. These rules keep LetsDate the same on all of them:

- The database decides when two things happen at the same moment, with unique keys and locked rows. The code never reads a value, thinks about it and
  writes it back.
- No rule depends on upper and lower case or on accents in the database. User names that differ only in upper and lower case are the same, and `jose`
  and `josé` are two names, everywhere.
- Ids are made by LetsDate and not by the database. They are version 7 UUIDs, which sort by the time they were made. Times are stored in UTC.
- Each change of a table comes with a migration for all four.

So `database copy` can take the data from one kind to another as it is.

### Folders in the file store

| Path | What |
|---|---|
| `photos/<member id>/<photo id>/` | `full.webp`, `card.webp` and `thumb.webp`, at most 1080, 480 and 96 pixels wide |
| `chat/<conversation id>/<picture id>/` | `full.webp` and `thumb.webp`, whose longer side has at most 1600 and 400 pixels |

A stored file never changes. Do not rename or delete files by hand, because the database names them.

When a photo, a conversation or an account is deleted, LetsDate deletes its rows and notes the folder in `FileCleanup`, both in one step. Then it
deletes the folder. If the store does not answer, a job that runs every hour does it later. Nobody can get the files in the meantime.

### When one of them is away

| Away | What happens |
|---|---|
| Database | LetsDate cannot work. `/health/ready` answers 503, so a proxy stops sending visitors. When it is back, LetsDate goes on without a restart |
| File store | photos show a placeholder, and nobody can add one. Texts work, and `/health/ready` still answers 200 |

### Several servers

SQLite is for one node. Several nodes need one of the other three, and every node must reach the same file storage, see
[Several servers](Several-Servers.md#database).
