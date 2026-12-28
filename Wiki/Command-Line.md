# Command line

Most things in LetsDate are done in the browser. A few are done with a command on the server: moving the data to another database, showing the SQL of
an update, and getting back in when no administrator is left.

- [How to run a command](#how-to-run-a-command)
- [When no administrator is left](#when-no-administrator-is-left)
- [The commands for the database](#the-commands-for-the-database)
- [Move to another database](#move-to-another-database)
- [In detail](#in-detail)

## How to run a command

A command is the program of LetsDate with some words behind it. It does its work and ends, and does not start the website. How the program is called
depends on [how you installed it](Install.md). This command shows all the others:

| Way | Command |
|---|---|
| Windows, in a PowerShell that was started as administrator | `& 'C:\Program Files\LetsDate\LetsDate.exe' help` |
| Linux | `sudo sh -c 'cd /var/lib/letsdate && runuser -u letsdate -- /opt/letsdate/LetsDate help'` |
| Docker, in the folder `Docker` | `docker compose exec app dotnet LetsDate.dll help` |
| Docker, while LetsDate is stopped | `docker compose run --rm app help` |
| Kubernetes | `kubectl exec deployment/letsdate --namespace letsdate -- dotnet LetsDate.dll help` |
| From the source code, in the folder `Backend` | `dotnet run --project LetsDate -- help` |

In place of `help` you write the command. The examples on this page show only the words that go there. `--help` behind a command explains it, for
example `database copy --help`.

A command uses the settings of LetsDate, so it works on the same database. If you run it from the source code, give it the same settings as the
application.

## When no administrator is left

Nobody can sign in as administrator any more: the password is forgotten and there is no mail server, or the person has left. This makes another
account an administrator:

```
accounts make-admin anna
```

`anna` is the user name, not the name that members see. The account has to exist. If there is none that you can use, register one first.

Afterwards the person signs in as always and finds "Administration" in the menu behind their picture. There they can make a link for a new password
for others. Whoever can run this command has full control of LetsDate anyway, so it asks for no password.

## The commands for the database

| Command | What it does |
|---|---|
| `database migrations list` | shows the changes of the tables, called migrations, and which of them this database has |
| `database migrations migrate` | brings the tables to the latest version. LetsDate does this by itself at every start. With `--name`, to a certain version, also back |
| `database migrations script` | shows the SQL, for a company in which somebody has to approve or run it |
| `database copy` | copies all data to another database, also of another kind |
| `database clear` | deletes all rows |
| `database populate --record-count 1000` | fills the tables with random rows, for tests of the speed. Never use it on real data |

**`copy` deletes what is in the target, and `clear` deletes everything.** Both do nothing until you add `--accept-data-loss`. Stop LetsDate before you
run one of them, and make a [backup](Upgrade-and-Backup.md#make-a-backup) first.

## Move to another database

Many people begin with SQLite and move to a database server later:

1. Create an empty database on the server, and a user who may create tables in it, see
   [Set up a database server](Databases-and-Files.md#set-up-a-database-server).
2. Stop LetsDate, so that nobody writes anything during the move.
3. Copy the data. This is one line:

   ```
   database copy --to-db-type Postgres --to-db-connection-string "Host=db.example.com;Port=5432;Database=letsdate;Username=letsdate;Password=..." --accept-data-loss
   ```

   | Way | While LetsDate is stopped |
   |---|---|
   | Windows, Linux | the command from the table above works as it is |
   | Docker | use the line with `docker compose run` |
   | Kubernetes | start the pod `letsdate-backup` as in steps 1 and 2 of [the backup](Upgrade-and-Backup.md#kubernetes), and write `letsdate-backup` in place of `deployment/letsdate` |

4. Enter the new database in the [settings](Databases-and-Files.md#settings-of-the-database), and start LetsDate.
5. Open a few profiles and conversations. Keep the old file until you are sure, and then delete it, because it is full of personal data.

The photos are not in the database. They stay where they are, see [Move the files](Databases-and-Files.md#move-the-files-to-another-store).

## In detail

### Another database than that of the settings

`list`, `migrate`, `clear` and `populate` take `--db-type` (`Sqlite`, `Postgres`, `SqlServer`, `MySql`), `--db-connection-string` and `--db-schema`.
`copy` has them twice, as `--from-db-type` and `--to-db-type` and so on. What you leave out comes from the settings.

### SQL for somebody else

`database migrations script` shows the SQL for an empty database. For an update, name the last migration that the database has, as `list` shows it:

```
database migrations script --last-applied-migration 20261227195202_Initial
```

With `--script-type Idempotent` the SQL checks by itself what is there already. The SQL is for the kind of database in the settings.

### When the tables are older than the program

`copy` and `clear` work with the latest version of the tables. When a database has an older one, they ask you to add `--perform-migration`. `copy`
brings the source back to its old version afterwards.

### What the commands do not read

Values that an administrator changed on the page Administration > Settings are in the database. The commands read only the file and the environment.
This makes no difference to them, because the database itself cannot be changed on that page.

### Passwords on the command line

A connection string on the command line can stay in the history of the shell, and other users of the computer can see it while the command runs. Clear
the history afterwards, or run the command where nobody else works.
