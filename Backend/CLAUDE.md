# Backend

ASP.NET Core on .NET 10. The rules of the repository are in `../AGENTS.md`; this file has the patterns of the code. All commands run in `Backend/`.

```bash
git submodule update --init                    # once, after cloning
dotnet run --project LetsDate                  # http://localhost:5100, in Development with /swagger
dotnet build LetsDate.slnx -c Release          # 0 warnings in our projects
dotnet test LetsDate.slnx -c Release
dotnet format LetsDate.slnx --verify-no-changes --exclude submodules/
```

The tests in `LetsDate.Tests/Live/` need real servers; `compose.yaml` there starts them and tells how to run the tests.

## Projects

| Project | What |
|---|---|
| `LetsDate/` | The host. `Program.cs` puts the parts together, `ApiSetup.cs` decides how it answers, `SettingsCheck.cs` collects the checks at the start |
| `Common/` | Error codes, the data folder, reading of settings. No project of ours below it |
| `Database/` | `AppDb` with all tables, a class and a folder of migrations for each engine |
| `Services.App/` | Health checks, version, claims of scheduled jobs |
| `Services.FileStorage/` | `IFileStore`: files in a folder or in one of six other stores |
| `Services.Email/` | `IEmailSender`: mail over SMTP |
| `submodules/` | CommonLibraries and Cloud.File.Storage.Manager. Never edit them here. The empty files next to them keep our build settings out |

## A new feature

1. Create the project: a folder `Services.<Name>/` with a copy of `Services.App/Services.App.csproj`, then
   `dotnet sln LetsDate.slnx add Services.<Name>`. The build settings and the namespace come from `Directory.Build.props`.
2. Reference it twice, with `dotnet add <project> reference Services.<Name>`: from `Database`, which has its tables, and from `LetsDate`, which starts it.
3. Write in it `Models/`, `DTOs/`, `Controllers/`, `I<Name>DbContext : IDbContext` with a `DbSet` for each table, and `Startup.cs` with
   `Add<Name><TDb>() where TDb : I<Name>DbContext`, which registers `AddScoped<I<Name>DbContext>(s => s.GetRequiredService<TDb>())`.
   The build tells MVC about the controllers.
4. Add the interface and its tables to `Database/AppDb.cs`, and one line to `LetsDate/Program.cs`.
5. Run `dotnet build`, which `dotnet ef` needs after a new project. Then create the migrations for all four engines, see
   [A changed table](#a-changed-table).
6. New settings: a comment above each value in `LetsDate/appsettings.json`, and a check that `LetsDate/SettingsCheck.cs` calls.
   `ReadSection` finds wrong forms, `CheckJob` also a wrong schedule. How a comment looks is under [Settings](#settings).
7. Tests in `LetsDate.Tests/`. A public endpoint also gets a line in [Public endpoints](#public-endpoints).

## Patterns

- **Tables** derive from `DbModel<T>` and set their lengths and indexes themselves. The key is a `Guid`, `= Guid.CreateVersion7()`, with
  `builder.Property(e => e.Id).ValueGeneratedNever()`: otherwise EF Core takes a new row that is found through a relation for an old one.
- **Times** are UTC. `AppDb` cuts them to microseconds and gives them back as UTC, so browsers get a `Z`.
- **DTOs** are named `<Entity>DTO`, `Create<Entity>DTO`, `Query<Entity>DTO`. Entities never leave a controller. Copy with `Convert` of CommonLibraries or by hand.
- **Errors:** `throw Errors.NotFound("There is no such member.")`. Every error has the same body, also a 404 for an unknown address below `/api`.
  A new code goes to the end of `ErrorCode`.
- **Unique rows:** insert, and look for the other row when `SaveChangesAsync` throws `DbUpdateException`. Each engine reports it differently.
  A refused insert is not logged as an error (`AppDbFactory`).
- **Changes that two servers can make at once:** `ExecuteUpdateAsync` with the old state in the condition, then check the number of rows.
- **Scheduled jobs:** an `IHostedJob` of CommonLibraries runs on every server. Its `Run` calls `IJobRunService.RunOnceAsync`, which lets one server
  work in each interval. The first claim makes the row of the job. A run whose server dies is not repeated, so a job looks for everything that is left, not for "since the last run".
- **Files:** `IFileStore.SaveAsync` returns the key for the database. A stored file never changes. Files that go together, such as the sizes of
  a photo, get a folder of their own and names from the caller; `DeleteFolderAsync` deletes them all, also when it is repeated. Controllers check who may see it and then
  `return await this.SendFileAsync(files, key, contentType, cancelToken)`. The content type is found out by us, never taken from the uploader.
- **Mail:** `IEmailSender.IsEnabled` is false without a mail server, and every page that needs mail has another way then.
- **Readiness:** `AddReadyCheck` only for what a server can do nothing without, which is the database. Everything else that servers share is
  added with `AddOptionalReadyCheck`: if it took a server out, it would take all of them out at once.
- **Comments** say why, and what goes wrong otherwise. A warning in the log says what is wrong, what can happen and what to do.
- **`Program.cs`** reads like a table of contents: command line, host, services, start, middleware and endpoints. Each line has a comment that
  says what it adds, and why it is there if the order matters.
- **Start:** everything that can fail before the first request is inside the `try` of `Program.cs`, with its `step`. It ends in one line, and the
  stack trace is in the log at the level `Debug`.
- **Time** comes from `TimeProvider`, so tests can move it.

## Settings

`appsettings.json` is the guide for administrators: they can set everything up without any other page.

- Above a section: what it is for. Above a value: `(Required)` or `(Optional)`, what it does, what it accepts, `Default:` and an example when
  the form is not obvious.
- A choice lists every value on a line of its own, `// - Redis: what it does and when to take it`, with `(default)` behind one of them.
- `NOTE:` is for a condition, `WARNING:` for something that breaks or is unsafe. A value of a provider names the page of its portal.
- Choices are names, not numbers. Secrets are empty. The class of the settings repeats the default and the unit.
- The file has the form that an update writes: no empty lines, one value or entry in each line. Tests check this, the comments and the choices.

## A changed table

Each engine has migrations of its own. Give them the same name:

```bash
dotnet tool restore
for engine in Sqlite Postgres SqlServer MySql; do
  dotnet ef migrations add <Name> --context ${engine}Db --output-dir Migrations/$engine --project Database
done
```

A test fails when an engine has no migration for the latest tables.

The application migrates its database at the start. The same and more by command, with the settings of the application or with `--db-type` and
`--db-connection-string`; `--help` behind each command explains it:

```bash
dotnet run --project LetsDate -- database migrations list      # which ones are applied
dotnet run --project LetsDate -- database migrations migrate   # to the latest, or to --name; also back
dotnet run --project LetsDate -- database migrations script    # the SQL, for somebody who has to approve it
dotnet run --project LetsDate -- database copy                 # to another database, also of another engine
dotnet run --project LetsDate -- database clear                # deletes all rows
dotnet run --project LetsDate -- database populate             # random rows for load tests
```

## Public endpoints

Every controller needs a login (`MapControllers().RequireAuthorization()`). These do not, and a test compares this list with the application:

| Address | Why |
|---|---|
| `/api/app` | The version, which the frontend shows before the login |
| `/health/live` | For the platform: the process answers |
| `/health/ready` | For the platform: 200 while the database answers. A cache or file store that is away is `Degraded` in the body, and still 200. 503 during a shutdown. It names no reason; that is in the log |
| `/api/{**rest}` | The error for an unknown address |
| `/hubs/{**rest}` | The same |
| `/health/{**rest}` | The same |

With a built frontend in `LetsDate/wwwroot/Frontend`, its files and its page for unknown paths are public too. `/openapi` and `/swagger` exist in
Development only.

## Copying this base

LetsShop and LetsMeet start as a copy of this folder. The name is in it in three spellings: `LetsDate` (projects, namespaces, texts), `letsdate`
(database, cache keys, containers) and `LETSDATE` (the variable of the live tests). The ports are 5100 for the application and 31000 to 31999
for the test servers. In the root of the other repository, here for LetsShop with 5200 and 32000 to 32999, and with a commit of LetsDate that has no features yet:

```bash
git -C ../LetsDate archive <commit> Backend .github/workflows/ci.yml | tar x
rmdir Backend/submodules/CommonLibraries Backend/submodules/Cloud.File.Storage.Manager
for library in CommonLibraries Cloud.File.Storage.Manager; do
  git submodule add "$(git -C ../LetsDate config -f .gitmodules "submodule.Backend/submodules/$library.url")" Backend/submodules/$library
  git -C Backend/submodules/$library checkout "$(git -C ../LetsDate/Backend/submodules/$library rev-parse HEAD)"
done
grep -rlIE 'letsdate|5100|31[0-9]{3}' -i Backend .github --exclude-dir=submodules |
  xargs sed -i -E 's/LetsDate/LetsShop/g; s/letsdate/letsshop/g; s/LETSDATE/LETSSHOP/g; s/\b5100\b/5200/g; s/\b31([0-9]{3})\b/32\1/g'
find Backend -depth -name '*LetsDate*' -not -path '*/submodules/*' | while read -r path; do mv "$path" "$(dirname "$path")/$(basename "$path" | sed s/LetsDate/LetsShop/)"; done
```

Then look for what is left, delete this section and run the tests:

```bash
grep -rniE 'letsdate|\b5100\b|\b31[0-9]{3}\b' Backend .github --exclude-dir=submodules    # finds nothing
find Backend -iname '*letsdate*' -not -path '*/submodules/*'                              # finds nothing
```
