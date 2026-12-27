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

1. A project `Services.<Name>` with `Startup.cs` (`Add<Name><TDb>`), `I<Name>DbContext : IDbContext` for its tables, `Models/`, `DTOs/`, `Controllers/`.
   Its assembly is named to MVC with `AddControllers().AddApplicationPart(...)`.
2. `AppDb` implements the interface. `Startup` registers it: `AddScoped<I<Name>DbContext>(s => s.GetRequiredService<TDb>())`.
3. One line in `Program.cs`. Settings get a comment in `appsettings.json` and a check that `SettingsCheck` calls.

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
  work in each interval; `AddJobRun("<name>")` next to `AddHostedJob` gives the job its row at the start. A run whose server dies is not repeated, so a job looks for everything that is left, not for "since the last run".
- **Files:** `IFileStore.SaveAsync` returns the key for the database. A stored file never changes. Controllers check who may see it and then
  `return await this.SendFileAsync(files, key, contentType, cancelToken)`. The content type is found out by us, never taken from the uploader.
- **Mail:** `IEmailSender.IsEnabled` is false without a mail server, and every page that needs mail has another way then.
- **Readiness:** `AddReadyCheck` only for what a server can do nothing without, which is the database. Everything else that servers share is
  added with `AddOptionalReadyCheck`: if it took a server out, it would take all of them out at once.
- **Time** comes from `TimeProvider`, so tests can move it.

## A changed table

Each engine has migrations of its own. Give them the same name:

```bash
dotnet tool restore
for engine in Sqlite Postgres SqlServer MySql; do
  dotnet ef migrations add <Name> --context ${engine}Db --output-dir Migrations/$engine --project Database
done
```

A test fails when an engine has no migration for the latest tables.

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
