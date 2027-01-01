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
| `LetsDate/` | The host. `Program.cs` puts the parts together, `Controllers/` has `/api/app`, and `Startup/` has what only the start needs: what to run (`StartupInfo`, `InitFlag`), the checks of the settings (`SettingsCheck`), the answers to errors (`ErrorAnswers`), the description of the API (`OpenApiSetup`), the hint for multi-node installations (`MultiNodeAdvice`) and the reason of a failed start (`StartFailure`) |
| `Common/` | What more than one project needs: error codes, permissions, reading and checking settings, the limits that several features use, the accounts and transactions as the features see them. No project of ours below it |
| `Database/` | `AppDb` with all tables, a class and a folder of migrations for each engine, the questions and interests of a new installation |
| `Services.App/` | The application itself: `IAppService` (start time, instance, version, database, folder), `IAppInitService` (what is done once at the start), health checks, claims of scheduled jobs |
| `Services.FileStorage/` | `IFileStore`: files in a folder or in one of six other stores, with the packages of [Cloud.File.Storage.Manager](https://github.com/NemesLaszlo/Cloud.File.Storage.Manager) |
| `Services.Email/` | `IEmailSender`: mail over SMTP |
| `Services.Members/` | Members, who sees whom, their profile and photos, likes, passes and blocks, the download of one's own data |
| `Services.Chat/` | Conversations, messages and the hub. Uses the members |
| `Services.Safety/` | Reports and the moderators. Uses the members and the chat, which know nothing about reports |
| `Services.DemoData/` | Invented people |
| `submodules/` | CommonLibraries. Never edit it here |

## Folders of a project

| Place | What |
|---|---|
| the project itself | `Startup.cs` and `I<Name>DbContext.cs`, nothing else |
| `Controllers/` | controllers only |
| `Models/` | what is stored, one entity in a file. A project with several areas has a folder for each: `Models/<Area>/` |
| `Models/DTOs/`, `Models/<Area>/DTOs/` | what goes over the wire, one class in a file with the name of the class |
| `Services/`, `Services/<Area>/` | the work: `I<Name>Service` next to `<Name>Service`, and what only they use |
| `Settings/` | the settings of the project (`<Name>Settings`) and its fixed limits (`<Name>Limits`). In `Common/` only the limits that several features use |
| `Jobs/`, `Filters/`, `Hubs/`, `Authorization/` | scheduled jobs, filters, hubs, permissions |

The namespace is that of the folder. `Startup.cs` has the class `StartupExtensions`: `Add<Name>` registers everything of the project in groups, with a
comment above each, and `Check<Name>Settings` says what is wrong with its settings. The solution shows the projects in the same order: Common, Services,
Tests, submodules.

A project uses only those below it, and a test has the list. When a feature needs something from one above it, it owns an interface with a stand-in that
does nothing, and the other one registers the real thing later: `IMemberNotifier` and `IConversationGate` belong to the members, and the chat takes them over.

## A new feature

1. Create the project: a folder `Services.<Name>/` with a copy of `Services.App/Services.App.csproj`, then
   `dotnet sln LetsDate.slnx add Services.<Name>`. The build settings and the namespace come from `Directory.Build.props`.
2. Reference it twice, with `dotnet add <project> reference Services.<Name>`: from `Database`, which has its tables, and from `LetsDate`, which starts it.
3. Put things into the folders of [Folders of a project](#folders-of-a-project). Write `I<Name>DbContext : IDbContext` with a `DbSet` for each table,
   and `Startup.cs` with
   `Add<Name><TDb>() where TDb : I<Name>DbContext`, which registers `AddScoped<I<Name>DbContext>(s => s.GetRequiredService<TDb>())`.
   The build tells MVC about the controllers.
4. Add the interface and its tables to `Database/AppDb.cs`, and one line to `LetsDate/Program.cs`.
5. Run `dotnet build`, which `dotnet ef` needs after a new project. Then create the migrations for all four engines, see
   [A changed table](#a-changed-table).
6. New settings: a class in `Settings/`, which `Add<Name>` binds, a comment above each value in `LetsDate/appsettings.json`, and
   `Check<Name>Settings` in `Startup.cs`, which `LetsDate/Startup/SettingsCheck.cs` calls. `CheckSection` finds wrong forms and broken rules,
   `CheckJob` a wrong schedule. How a comment looks is under [Settings](#settings).
7. Tests in `LetsDate.Tests/`, in a folder for the area. `TestEngines` runs a class on all four engines, `TestLogin` signs in, and `TestMembers` adds
   people to an application. `TwoServers` has two of them on one database, for what happens at the same moment, and `InterruptedTransactions` puts
   something between two steps of one request.
   Each endpoint gets a line in `Api/EndpointTable.cs`, and a public one also in [Public endpoints](#public-endpoints).

## Patterns

- **Tables** derive from `DbModel<T>` and set their lengths and indexes themselves. The key is a `Guid`, `= Guid.CreateVersion7()`, with
  `builder.Property(e => e.Id).ValueGeneratedNever()`: otherwise EF Core takes a new row that is found through a relation for an old one.
- **Times** are UTC. `AppDb` cuts them to microseconds and gives them back as UTC, so browsers get a `Z`.
- **Enums** are stored by their names, and JSON takes nothing but names. Renaming a value loses it in the rows that have it.
- **Foreign keys** say `OnDelete(DeleteBehavior.NoAction)`: no row takes others along. SQL Server refuses two such ways to one table, and most rows
  also have files. So the code deletes in the right order, and the database refuses when it forgets a table.
- **Check constraints** are written `[Position] >= 0`; `AppDb` puts the marks of the engine around the names. `database populate` fills numbers from 0 up,
  so a rule that needs more than that stops the command.
- **Rows as locks:** whoever changes photos, answers or interests first raises `Member.Revision`, and whoever changes something in a conversation, or
  blocks, first raises `Conversation.Revision`. That holds the row until the end of the transaction. Only then look at limits and rules.
  For members, `MemberRow` does it: `TakeOwnAsync` as the first statement also refuses somebody who was suspended a moment ago.
- **Texts that a moderator cleared** stay cleared. Whoever changes texts sends the `revision` of the page along, and `TakeOwnForTextsAsync` answers
  `ProfileChanged` when the page is older than the last clearing.
- **Lists of members** can pass thousands of rows, so the indexes of `Member` for the two orders also have the columns of the filters. A new filter needs its
  column there. Two more things keep SQL Server from a plan that takes seconds: the offset is a constant and no parameter (`MemberReader`), and
  Discover sorts by an expression (`DiscoverService`). Ask for anything more only for the members of the page.
- **DTOs** are named `<Entity>DTO` when they go out, `<Action><Entity>DTO` when they come in, and `Query<Entity>DTO` for a filter. Entities never leave a controller.
- **Text of people** is plain text with `[StringLength]` and `[PlainText]`, which refuses control characters. Store it with `Texts.OneLine`, or with
  `Texts.Lines` when it can have several.
- **Search and order by a name:** a column of its own with `Texts.ForSearch`, and `UseCollation(ExactCollation)` in `AppDb`. Upper case does not count and
  accents do, and every engine finds the same rows in the same order. In a query on the name itself, each engine decides that differently.
- **Who takes part:** `ActiveMemberFilter` lets only active members into an endpoint that needs a login. `[AllowSuspended]` also lets in members whom a
  moderator suspended, and `[AllowIncompleteProfile]` everybody with an account. The second one stands on everything for moderators and administrators, because
  the first administrator has no profile. The hub asks `ICurrentMember` at every call. Both then call `IMemberActivity.NoteAsync`, which writes the last
  activity every five minutes at most. Only for the person who is signed in: nobody is active because somebody else opens their profile.
- **Who sees whom:** start at `IMemberVisibility.VisibleToAsync(viewerId)` in every query that shows a member or something of one. Who is missing there
  answers 404 `NotFound`, the same as somebody who does not exist: nobody may find out that they were blocked. Whoever does something with another member
  starts with `EnsureVisibleAsync`.
- **Likes, passes and blocks** are rows that can be there once: add them with `RowOnce.AddOnceAsync`, which says whether this call did it. Doing or undoing
  something twice is no error. No answer, count, order or message may depend on the passes of somebody else.
- **Whether a like is mutual** is read after its own commit. Before that, two likes at the same moment do not see each other. Only the call that added the row
  tells the other one with `IMemberNotifier.MatchedAsync`, so nobody is told twice about the same like.
- **Whom somebody searches for** is made of a `MemberFilterDTO` by `MemberFilter`, for the list and for Discover.
- **What moderators do with a member** goes through `IMemberModerationService`, which joins the transaction of the caller. It checks inside the transaction that the
  member is not the moderator, and that only an administrator touches an account with a permission.
- **What somebody sees of a member** is made by `IMemberReader` and nowhere else: cards, profiles, one's own profile and the one for moderators. The user
  name goes only to moderators.
- **Accounts:** `User.GetAccountId()` is the signed-in person, in controllers and in the hub (`Context.User`), and the id of the profile. `IAccountQuery` has the user
  names. The features know nothing else about accounts. There is no login yet, so `Database/Services/AccountQuery.cs` has no accounts and nobody is visible.
- **The first profile** is made by `IMemberService.CreateAsync` with a `CreateMemberDTO`, for the registration. It checks the age and changes nothing for an account that
  has a profile.
- **Accounts that are being deleted:** somebody can delete the account while a request of it is on its way. Save its rows inside
  `IAccountQuery.SaveForAsync`, so the answer is 401 and not 500. Whoever has taken the row of the member does not need it: the row cannot go away meanwhile.
- **Transactions:** `ITransactionService.RunAsync`. A service that is called inside the work of another one joins its transaction. Messages to browsers and the
  deletion of files go into `AfterCommit`, because nobody can take them back.
- **Two transactions that wait for each other:** the database ends one of them, a deadlock, and `RunAsync` then runs the whole work again. So the work loads and
  creates by itself what it changes. A save outside a transaction does the same with `db.SaveDespiteDeadlocksAsync(...)`. Whoever catches a `DbUpdateException`
  inside a transaction and goes on adds `when (!ex.IsDeadlock())`, because the transaction is over then.
- **Limits:** what an administrator may change is in `<Name>Settings` with a `[Range]`, and is read through `IOptionsMonitor` each time. Everything else is a
  constant in `<Name>Limits`. Lengths of columns and of input use the same constant.
- **Own data:** a feature that stores something of a member adds it to the download in its `OwnDataPart`.
- **Errors:** `throw Errors.NotFound("There is no such member.")`. Every error has the same body, also a 404 for an unknown address below `/api`.
  What only the database can tell about a field is `Errors.InvalidField(nameof(input.Name), "…")`, which looks like every other wrong field.
  A new code goes to its group in `ErrorCode` and gets a method in `Errors`, with a fixed text: what a person typed goes into the details. A limit throws
  `LimitReachedException`, which adds the header `Retry-After`.
- **Unique rows:** insert with `SaveDespiteDeadlocksAsync`, and look for the other row when it throws `DbUpdateException`. Each engine reports it differently.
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
- **Comments in the code** say why, and what goes wrong otherwise. A warning in the log says what is wrong, what can happen and what to do.
- **`Program.cs`** has three methods. `Main` reads the command line and decides what to run. `createApp` registers the services, each with one short
  line above it. `initApp` does what comes before the first request, and adds the middleware. Which parts run is said by the flags of `StartupInfo`: a command
  needs none of them. A helper that only the start needs is a class in `Startup/`.
- **Start:** a failure before the first request ends in one line, `The application cannot start: ...`, and the exit code 1. The stack trace is in the log
  at the level `Debug`. What is done once at the start belongs in `AppInitService`, unless it belongs to a project above `Services.App`.
- **Time** comes from `TimeProvider`, so tests can move it.

## The API

Controllers are thin: they name the permission and the answers, call a service, and nothing else. An endpoint that has no code yet throws
`Errors.NotBuiltYet()`, which is a 501, but its input and its answers are described all the same.

- `[Authorize(nameof(Permission.<Name>))]` stands on the controller, or on each action when they differ.
- `<summary>` says what the endpoint does. `<remarks>Errors: NotFound, RateLimited.</remarks>` names the codes that it can answer with. Those that every
  endpoint can have (`InvalidInput`, `LoginRequired`, `Forbidden` for a missing permission, `ProfileIncomplete`, `MemberSuspended`, `Unexpected`) are left out.
- Return the DTO itself for a 200. For everything else name the status and the type: `[ProducesResponseType<PhotoDTO>(StatusCodes.Status201Created)]`.
- Lists are `PaginationDTO<T>` with `QueryPageDTO`.
- Whom somebody likes, passes or blocks is in the body of a request and never in its address, because addresses are kept in logs.

`openapi.json` is the description of the API. The frontend makes its client from it, so it is committed. After a change of an endpoint or a DTO write it again:

```bash
LETSDATE_WRITE_OPENAPI=1 dotnet test LetsDate.slnx --filter Name~The_file_describes_the_API
```

Without the variable the same test fails when the file is old. `LetsDate.Tests/Api/EndpointTable.cs` has a line for each endpoint with its permission, the profile
that it needs, its answers and its errors. Tests compare it with the description, and call every endpoint with and without the permission and the profile.

The contract of the hub `/hubs/chat` is `ChatHub` for what a browser can call and `IChatClient` for what the server sends. Each method takes one DTO and answers
with a `HubAnswerDTO`, which has the same error codes. Their types are in `openapi.json` too, so the client of the frontend has them. What a page misses on the hub it
gets with `Sync`, so every message there is also in the database.

## Permissions

`Common/Authorization/Permission.cs` has everything that an account can be given, with a comment for each value, and `PermissionTree` says which ones include others.
Everybody who is signed in has `Public`. `SuperAdmin` includes all others without being told. An endpoint names the one permission it needs.

A new permission needs three things: its value in the enum with a comment, its line in `PermissionTree`, and its name and sentence for the page Users of the frontend.
The policy for `[Authorize]` follows from the enum. "Not one's own" cannot be said in an attribute: the service checks it.

## Settings

`appsettings.json` is the guide for administrators: they can set everything up without any other page.

- Above a section: what it is for. Above a value, in one to three lines: what it does, what it accepts, and an example when the form is not obvious.
- A choice has the line `Options:` and then every value on a line of its own, `// - Redis: what it does and when to take it`, with `(default)` behind one
  of them.
- `NOTE:` is for a condition, `WARNING:` for something that breaks or is unsafe. Where to find a value in the portal of a provider is in the wiki.
- What a multi-node installation needs is said at the value: the same on every node, shared by all nodes, or one for each node.
- The order: `ConnectionStrings`, `CacheSettings`, `FileStorage`, `HttpSettings`, `Swagger`, `Serilog`, `UseDetailedExceptions`, and then the features.
- A relative path starts at the folder of the application, wherever it is started from.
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

A test fails when an engine has no migration for the latest tables. `LetsDate.Tests/Tables/` has the keys, indexes and foreign keys as lists: change them
together with the table, and give a new table a row in `TestRows.OneOfEach`. `TableRulesTests` and `DatabaseCommandTests` run on SQLite, and with
`LETSDATE_LIVE_TESTS=1` on the engines whose servers run. With `LETSDATE_SPEED_TESTS=1`,
`MemberListSpeedTests` measures the list, Discover and the likes with 100,000 members.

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
| `/api/app` | Name, links, version and the limits of the server, which the frontend needs before the login |
| `/health/live` | For the platform: the process answers |
| `/health/ready` | For the platform: 200 while the database answers. A cache or file store that is away is `Degraded` in the body, and still 200. 503 during a shutdown. It names no reason; that is in the log |
| `/api/{**rest}` | The error for an unknown address |
| `/hubs/{**rest}` | The same |
| `/health/{**rest}` | The same |

With a built frontend in `LetsDate/wwwroot/Frontend`, its files and its page for unknown paths are public too. `/openapi` and `/swagger` exist
only with `Swagger:Enabled`, which is on in Development.
