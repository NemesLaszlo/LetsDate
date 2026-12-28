# Upgrade and backup

This page says how to bring a new version of LetsDate, how to make a copy of the data that you can go back to, and how to go back.

- [What a backup has to hold](#what-a-backup-has-to-hold)
- [Make a backup](#make-a-backup)
- [Bring a new version](#bring-a-new-version)
- [Go back to a backup](#go-back-to-a-backup)
- [Move to another computer or another way](#move-to-another-computer-or-another-way)
- [When something goes wrong](#when-something-goes-wrong)
- [In detail](#in-detail)
- [Sources](#sources)

## What a backup has to hold

![The database, the pictures and your settings belong into a backup, the program and the cache do not](diagrams/backup-contents.png)

| | What | Where, as shipped |
|---|---|---|
| 1 | the database | `letsdate.db` in the data folder, and the files next to it whose names begin the same way |
| 2 | the pictures | the folder `files` in the data folder |
| 3 | your settings and passwords | not in the data folder. `appsettings.json`, `settings.env`, or your values and Secrets |

The first two belong together. Best they are from the same moment, so stop LetsDate while you copy them.

The program is not part of it. You can build it again. Redis holds nothing that has to last.

Three rules:

- **Keep the copy on another computer.** A copy next to the original is gone together with it.
- **Try once whether you can go back to it.** Only then do you know that it is complete.
- **Protect it like the original.** It holds personal data and passwords. An account that was deleted yesterday is still in the copy from the day
  before.

## Make a backup

These commands are for LetsDate as shipped, with SQLite and the pictures in the data folder. With a database server or another file store, read
[A database server or a cloud store](#a-database-server-or-a-cloud-store).

### Windows

In a PowerShell that was started as administrator. The first line makes a name with the date of today:

```powershell
$backup = "D:\Backup\LetsDate-$(Get-Date -Format yyyy-MM-dd)"
New-Item -ItemType Directory $backup
Stop-Service LetsDate
Copy-Item -Recurse 'C:\ProgramData\LetsDate' "$backup\data"
Copy-Item 'C:\Program Files\LetsDate\appsettings.json' $backup
Start-Service LetsDate
```

Check who can read the folder `D:\Backup`. The copy does not have the narrow rights of the original.

### Linux

```bash
sudo systemctl stop letsdate
sudo tar -czf letsdate-backup.tar.gz -C / var/lib/letsdate opt/letsdate/appsettings.json
sudo chmod 600 letsdate-backup.tar.gz
sudo systemctl start letsdate
```

`tar` packs everything into one file, here in the folder in which you are. It also keeps the owners of the files. `chmod 600` makes sure that only
root can read it.

### Docker

In the folder `Docker`. A short-lived container packs the volume into a file next to you:

```bash
docker compose stop
docker run --rm --pull never --user 0 --entrypoint tar --volume letsdate_data:/data:ro --volume "${PWD}:/backup" letsdate -czf /backup/letsdate-data.tar.gz -C /data .
docker compose start
```

Copy `letsdate-data.tar.gz`, and `settings.env` and `.env` if you have them, to another computer. The commands are the same in PowerShell. In Git Bash
on Windows, write `MSYS_NO_PATHCONV=1` in front of `docker run`.

### Kubernetes

Many clusters can make a copy of a volume by themselves, called a snapshot. If yours can, stop LetsDate and use that. Otherwise a small pod reads the
volume:

1. Make a file `backup-pod.yaml`. If your image comes from a registry, write its name into it, and `IfNotPresent` in place of `Never`:

   ```yaml
   apiVersion: v1
   kind: Pod
   metadata:
     name: letsdate-backup
   spec:
     securityContext:
       runAsUser: 1654
       runAsGroup: 1654
       fsGroup: 1654
     containers:
       - name: backup
         image: letsdate:latest
         imagePullPolicy: Never
         command: ["sleep", "infinity"]
         volumeMounts:
           - name: data
             mountPath: /data
     volumes:
       - name: data
         persistentVolumeClaim:
           claimName: letsdate-data
   ```

2. Stop LetsDate, start the pod, and pack the data into a file on your computer. Run this in Bash, because older versions of PowerShell damage the
   file:

   ```bash
   kubectl scale deployment/letsdate --replicas=0 --namespace letsdate
   kubectl wait --for=delete pod --selector app.kubernetes.io/instance=letsdate --namespace letsdate --timeout=60s
   kubectl apply --filename backup-pod.yaml --namespace letsdate
   kubectl wait --for=condition=Ready pod/letsdate-backup --namespace letsdate
   kubectl exec letsdate-backup --namespace letsdate -- sh -c 'cd /data && tar -czf - letsdate.db* files' > letsdate-data.tar.gz
   ```

3. Remove the pod and start LetsDate again:

   ```bash
   kubectl delete pod letsdate-backup --namespace letsdate
   kubectl scale deployment/letsdate --replicas=1 --namespace letsdate
   ```

Keep `my-values.yaml` with it, and the passwords from your Secrets in the place where you keep passwords.

## Bring a new version

![The order of an update: backup, get the new version, build, install, look](diagrams/update-order.png)

1. **Make a backup.** The new version may change the tables of the database, and the old one may not be able to read them then.
2. **Get the new version**, in the folder `LetsDate`. The first line shows which one you have. Write it down, so that you can go back:

   ```bash
   git log -1 --oneline
   git pull
   git submodule update --init
   ```

   Do not leave out the last line. `git pull` alone does not bring the two libraries.
3. **Build and install it:**

   | Way | Commands |
   |---|---|
   | Windows | `./publish.ps1` in the folder `Backend\package`, copy the new folder to the server, and run `./service.ps1 install` there as administrator |
   | Linux | `bash publish.sh linux-x64` in the folder `Backend/package`, copy the new folder to the server, and run `sudo bash service.sh install` there |
   | Docker | `bash run.sh` or `./run.ps1` in the folder `Docker` |
   | Kubernetes | build the image with a new tag, push it, write the tag into `my-values.yaml`, and run `helm upgrade letsdate ./letsdate --namespace letsdate --values my-values.yaml` in the folder `Docker/helm` |

4. **Look.** Open LetsDate, sign in and look at a page with pictures. The log must have no errors.

LetsDate is away while the new version starts. This usually takes seconds, and longer when a large database has to be changed. Nobody has to sign in
again.

Your settings stay. On Windows and Linux, new settings are added to `appsettings.json` with their explanation, and before that LetsDate keeps a copy
of the file next to it, `appsettings.json.backup.` with the date.

## Go back to a backup

**This replaces what is there now.** Everything that happened since the backup is lost. If the present data may still be of use, make a backup of it
first.

If you go back because of a new version, bring back the old program as well. Take the commit that you wrote down, for example `1a2b3c4`, and build it
as [above](#bring-a-new-version):

```bash
git checkout 1a2b3c4
git submodule update --init
```

Do not start the old program with the new database, and do not start the new program with the old one, because it would change it again. So leave out
the last command below, the one that starts LetsDate, and install the old version instead. That starts it. For the next update after that, go back to
the newest code first: `git checkout main`.

### Back on Windows

```powershell
$backup = 'D:\Backup\LetsDate-2026-12-28'
Stop-Service LetsDate
Remove-Item -Recurse 'C:\ProgramData\LetsDate\*'
Copy-Item -Recurse "$backup\data\*" 'C:\ProgramData\LetsDate'
Copy-Item "$backup\appsettings.json" 'C:\Program Files\LetsDate'
Start-Service LetsDate
```

On a new computer, install LetsDate first and then run these lines.

### Back on Linux

```bash
sudo systemctl stop letsdate
sudo find /var/lib/letsdate -mindepth 1 -delete
sudo tar -xzf letsdate-backup.tar.gz -C /
sudo systemctl start letsdate
```

On a new computer, install LetsDate first. If the user `letsdate` has another number there, give the files to it before the start:
`sudo chown -R letsdate:letsdate /var/lib/letsdate`.

### Back with Docker

In the folder `Docker`, with `letsdate-data.tar.gz` in it. The second line builds the image, and makes the volume if this is a new computer:

```bash
docker compose stop
docker compose up --no-start --build
docker run --rm --pull never --user 0 --entrypoint sh --volume letsdate_data:/data --volume "${PWD}:/backup" letsdate -c "rm -rf /data/* && tar -xzf /backup/letsdate-data.tar.gz -C /data"
docker compose up --detach
```

### Back on Kubernetes

Stop LetsDate and start the pod as under [Kubernetes](#kubernetes), without the last line that packs the data. Then:

```bash
kubectl exec letsdate-backup --namespace letsdate -- sh -c 'rm -rf /data/letsdate.db* /data/files'
kubectl exec -i letsdate-backup --namespace letsdate -- tar -xzf - -C /data < letsdate-data.tar.gz
```

Remove the pod and start LetsDate again, as in the last step there. If you go back to an old version, run `helm upgrade` with its tag in place of
`kubectl scale`.

### Check it

Sign in, and look at something that you know was there: a photo, or the last message of a chat. The folder `files` has to belong to the same backup as
the database, otherwise pictures are missing.

## Move to another computer or another way

The data is the same everywhere, so a backup from Windows also works with Docker.

1. Make a backup, and leave the old LetsDate switched off. Two of them with the same data would go different ways from then on.
2. Install LetsDate in the new place. Do not create an administrator, because yours is in the backup.
3. Stop the new one, and put `letsdate.db` and the folder `files` into its data folder. [Where everything is](Install.md#where-everything-is) names it
   for each way. The commands under [Go back to a backup](#go-back-to-a-backup) do this.
4. Bring your settings over by hand. In `appsettings.json` and in environment variables they have the same names, see [Settings](Install.md#settings).
   Do not take over `DataFolder` and `HttpSettings:Urls`.
5. Start it, and look whether everything is there. Then let the name of your address lead to the new computer.

For the backup of another way, pack the file in the form that the commands expect: `letsdate.db` and `files` at the top of `letsdate-data.tar.gz`,
without a folder around them.

To move from SQLite to a database server, see [Move to another database](Command-Line.md#move-to-another-database).

## When something goes wrong

| What you see | What to do |
|---|---|
| After an update, the installation stops with `LetsDate cannot start` | the reason is above this line. Correct it and run the same command again. The old version is replaced already, so if you cannot correct it, [go back](#go-back-to-a-backup) |
| `Backend/submodules/CommonLibraries is empty.`, or the build names missing types | `git submodule update --init` was left out |
| `unable to open database file` after going back | the account of LetsDate may not read the files. Run `install` again on Windows, or the `chown` above on Linux |
| `database disk image is malformed` | the copy was made while LetsDate was running, or an old file with the ending `-wal` was left next to it. Take the backup again, into an empty folder |
| The form for the first administrator shows up after going back | LetsDate has an empty database. Stop it, and check whether `letsdate.db` is directly in the data folder |

## In detail

### The database is updated by itself

A new version brings the tables to its own form before it answers the first request. With several servers and a database server, one does it and the
others wait. On Windows the script does it before the service starts, everywhere else LetsDate does it at its start:

| Way | How long it may take |
|---|---|
| Windows | as long as it needs |
| Linux | 30 minutes, `TimeoutStartSec` in the service |
| Docker | the script waits 5 minutes and then says that LetsDate does not answer. The update goes on, and `docker compose logs --follow` shows it |
| Kubernetes | 10 minutes, the value `startSeconds` |

Raise the value before the update of a very large database, and do not stop LetsDate in the middle of it.

### The files next to the database

SQLite writes new entries into a file `letsdate.db-wal` first and moves them into the database later. A third file, `letsdate.db-shm`, belongs to it.
After a normal stop, both are usually gone. If they are there, they belong to the copy. A database file with the `-wal` file of another moment can be
damaged, so empty the folder before you bring a backup back.

### A database server or a cloud store

| What | How |
|---|---|
| PostgreSQL | `pg_dump --format=custom --file=letsdate.dump --dbname="host=db.example.com dbname=letsdate user=letsdate"`, and back with `pg_restore` |
| SQL Server, MySQL | their own backup, such as `BACKUP DATABASE` or `mysqldump` |
| S3, Azure Blob Storage and other stores | their own functions, such as versions of a bucket, or a copy with the tool of the provider |

These tools can work while LetsDate runs. Then copy **the database first and the files afterwards**. A picture that was added in between is an extra
file, which does no harm. The other way around, the database would name a file that is missing.

### What else to keep

| What | When you have it |
|---|---|
| the certificate for the keys of the login, `LoginSettings:KeyCertificate` | without it, everybody has to sign in again after going back |
| your own files next to the program, such as certificates | they are not in the data folder |
| the settings of your proxy | they are not part of LetsDate |

### Several servers

Stop all of them before you go back to a backup. For an update, the new version changes the tables while old servers may still run for a moment. On
Kubernetes this is the normal way. If you update by hand, stop all servers, update one, and start the others when it answers.

### Every night

A backup that depends on somebody's memory is missing on the day you need it. Put the commands into a file and let the computer run it at night: with
the Task Scheduler on Windows, or with `cron` or a systemd timer on Linux. Give each file a name with the date, and delete the old ones after a time
that fits your privacy text.

## Sources

- [How to corrupt an SQLite database file](https://www.sqlite.org/howtocorrupt.html), on copies of a database in use and on the `-wal` file
- [Volumes in Docker](https://docs.docker.com/engine/storage/volumes/), with a backup of a volume
- [`pg_dump`](https://www.postgresql.org/docs/current/app-pgdump.html)
- [Snapshots of volumes in Kubernetes](https://kubernetes.io/docs/concepts/storage/volume-snapshots/)
