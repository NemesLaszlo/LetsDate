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
| 1 | the database | `database.db` in the data folder, and the files next to it whose names begin the same way |
| 2 | the pictures | the folder `FileStorage` in the data folder |
| 3 | your settings and passwords | not in the data folder. `settings.env`, or your values and Secrets |

The first two belong together. Best they are from the same moment, so stop LetsDate while you copy them.

The program is not part of it. You can build it again. Redis holds nothing that has to last.

Three rules:

- **Keep the copy on another computer.** A copy next to the original is gone together with it.
- **Try once whether you can go back to it.** Only then do you know that it is complete.
- **Protect it like the original.** It holds personal data and passwords. An account that was deleted yesterday is still in the copy from the day
  before.

## Make a backup

These commands are for LetsDate as shipped: with SQLite and the pictures in the data folder, and on Kubernetes with the built-in PostgreSQL. With a
database server of your own or another file store, read
[A database server or a cloud store](#a-database-server-or-a-cloud-store).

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

LetsDate keeps its data in two places here: the built-in PostgreSQL has the database, and a volume has the pictures. The passwords are in Secrets, and
belong into the backup too, because the database cannot be opened without them.

![From the cluster into a safe place: the database with pg_dump, the pictures through a small pod, and a copy of the settings and passwords](diagrams/backup-kubernetes.png)

*Three things leave the cluster. The small pod is only there because nobody can look into a volume without one.*

Run this in Bash, because older versions of PowerShell damage the files.

Many clusters can make a copy of a volume by themselves, called a snapshot. If yours can, stop LetsDate and use that for both volumes. Otherwise a
small pod with the settings and the volume of LetsDate does it:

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
         envFrom:
           - secretRef:
               name: db-login             # with a database of your own, the name of your Secret
         volumeMounts:
           - name: data
             mountPath: /app/data
           - name: settings
             mountPath: /app/appsettings.json
             subPath: appsettings.json
     volumes:
       - name: data
         persistentVolumeClaim:
           claimName: filestore-claim
       - name: settings
         configMap:
           name: letsdate-config
   ```

2. Stop LetsDate, and start the pod:

   ```bash
   kubectl scale deployment/letsdate-deployment --replicas=0 -n letsdate-namespace
   kubectl wait --for=delete pod -l app=letsdate-pod -n letsdate-namespace --timeout=60s
   kubectl apply -f backup-pod.yaml -n letsdate-namespace
   kubectl wait --for=condition=Ready pod/letsdate-backup -n letsdate-namespace
   ```

   The last line ends with `pod/letsdate-backup condition met`. People cannot open LetsDate from now until step 4.

3. Write the built-in database and the pictures into two files on your computer:

   ```bash
   kubectl exec deploy/db-deployment -n letsdate-namespace -- pg_dump -U letsdate -d letsdate --no-owner > letsdate.sql
   kubectl exec letsdate-backup -n letsdate-namespace -- tar -czf - -C /app/data FileStorage > letsdate-data.tar.gz
   ```

   Look at both files before you go on: `tail letsdate.sql` has to show `PostgreSQL database dump complete`, and `tar -tzf letsdate-data.tar.gz` lists
   the pictures. With SQLite, leave the first line out, and write `FileStorage database.db` at
   the end of the second one. For a database server of your own, see [A database server or a cloud store](#a-database-server-or-a-cloud-store).
4. Remove the pod, and start LetsDate again:

   ```bash
   kubectl delete pod letsdate-backup -n letsdate-namespace
   kubectl scale deployment/letsdate-deployment --replicas=1 -n letsdate-namespace
   ```

   With several servers, write the number of `app.replicationFactor` in place of `1`. Helm 4 notices a different number, and stops the next
   `helm upgrade` with `conflict occurred while applying object`.

Keep `my-values.yaml` and `my-appsettings.json` with it, and the passwords from your Secrets in the place where you keep passwords. This shows the one of
the built-in database:

```bash
kubectl get secret db-login -n letsdate-namespace -o jsonpath='{.data.POSTGRES_PASSWORD}' | base64 -d
```

## Bring a new version

![The order of an update: backup, get the new version, build, install, look](diagrams/update-order.png)

1. **Make a backup.** The new version may change the tables of the database, and the old one may not be able to read them then.
2. **Get the new version**, in the folder `LetsDate`. The first line shows which one you have. Write it down, so that you can go back:

   ```bash
   git log -1 --oneline
   git pull
   git submodule update --init
   ```

   Do not leave out the last line. `git pull` alone does not bring the library that LetsDate is built with.
3. **Build and install it:**

   | Way | Commands |
   |---|---|
   | Docker | `bash run.sh` or `./run.ps1` in the folder `Docker` |
   | Kubernetes | build the image with a new tag, push it, write the tag into `my-values.yaml`, and run `helm upgrade letsdate . --values my-values.yaml --set-file appSettings=my-appsettings.json` in the folder `Docker/kubernetes-helm-chart` |

4. **Look.** Open LetsDate, sign in and look at a page with pictures. The log must have no errors.

LetsDate is away while the new version starts. This usually takes seconds, and longer when a large database has to be changed. Nobody has to sign in
again.

Your settings stay. New ones have their defaults, and `Backend/LetsDate/appsettings.json` explains them.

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

### Back with Docker

In the folder `Docker`, with `letsdate-data.tar.gz` in it. The second line builds the image, and makes the volume if this is a new computer:

```bash
docker compose stop
docker compose up --no-start --build
docker run --rm --pull never --user 0 --entrypoint sh --volume letsdate_data:/data --volume "${PWD}:/backup" letsdate -c "rm -rf /data/* && tar -xzf /backup/letsdate-data.tar.gz -C /data"
docker compose up --detach
```

### Back on Kubernetes

Stop LetsDate and start the pod as in steps 1 and 2 under [Kubernetes](#kubernetes). Then empty the database and read the old one in, and do the same
with the pictures:

```bash
kubectl exec deploy/db-deployment -n letsdate-namespace -- psql -U letsdate -d letsdate -c 'DROP SCHEMA public CASCADE; CREATE SCHEMA public;'
kubectl exec -i deploy/db-deployment -n letsdate-namespace -- psql -U letsdate -d letsdate -v ON_ERROR_STOP=1 -q < letsdate.sql
kubectl exec letsdate-backup -n letsdate-namespace -- rm -rf /app/data/FileStorage
kubectl exec -i letsdate-backup -n letsdate-namespace -- tar -xzf - -C /app/data < letsdate-data.tar.gz
```

The first line lists the tables that it removed (`drop cascades to ...`). The second one writes nothing when everything went well, and stops at the first
error otherwise.

With SQLite, leave out the first two lines, and delete `/app/data/database.db`, `database.db-shm` and `database.db-wal` with the folder.

Remove the pod and start LetsDate again, as in the last step there. If you go back to an old version, write its tag into
`my-values.yaml`, and run `helm upgrade` in place of `kubectl scale`. Add `--force-conflicts` with Helm 4, because you stopped LetsDate by hand.

### Check it

Sign in, and look at something that you know was there: a photo, or the last message of a chat. The folder `FileStorage` has to belong to the same backup as
the database, otherwise pictures are missing.

## Move to another computer or another way

The pictures and the file of SQLite are the same everywhere, so a backup from Docker also works on Kubernetes, when you
[choose SQLite there](Install-Kubernetes.md#sqlite). For the built-in PostgreSQL of Kubernetes, move the database afterwards.

1. Make a backup, and leave the old LetsDate switched off. Two of them with the same data would go different ways from then on.
2. Install LetsDate in the new place. Do not create an administrator, because yours is in the backup.
3. Stop the new one, and put `database.db` and the folder `FileStorage` into its data folder. [Where everything is](Install.md#where-everything-is) names it
   for each way. The commands under [Go back to a backup](#go-back-to-a-backup) do this.
4. Bring your settings over by hand. They have the same names everywhere, see [Settings](Settings.md).
5. Start it, and look whether everything is there. Then let the name of your address lead to the new computer.

For the backup of another way, pack the file in the form that the commands expect: `database.db` and `FileStorage` at the top of `letsdate-data.tar.gz`,
without a folder around them.

To move from SQLite to a database server, see [Move to another database](Command-Line.md#move-to-another-database).

## When something goes wrong

If LetsDate does not start after an update, the reason is in the log. Correct it and run the same command again. The old version is replaced already, so
if you cannot correct it, [go back](#go-back-to-a-backup).

[Troubleshooting](Troubleshooting.md#after-an-update-or-a-restore) says what else can happen after an update or after going back.

## In detail

### The database is updated by itself

A new version brings the tables to its own form before it answers the first request. With several nodes and a database server, one does it and the
[others wait](Several-Servers.md#database):

| Way | How long it may take |
|---|---|
| Docker | the script waits 5 minutes and then says that LetsDate does not answer. The update goes on, and `docker compose logs --follow` shows it |
| Kubernetes | 10 minutes, the value `app.startSeconds` |

Raise the value before the update of a very large database, and do not stop LetsDate in the middle of it.

### The files next to the database

SQLite writes new entries into a file `database.db-wal` first and moves them into the database later. A third file, `database.db-shm`, belongs to it.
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
| your own files, such as certificates | they are not in the data folder |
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
