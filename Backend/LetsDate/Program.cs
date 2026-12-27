using CommonLibraries;
using CommonLibraries.AspNetCore.Cli;
using CommonLibraries.AspNetCore.Services.AppSettingsPatch;
using LetsDate;
using LetsDate.Common;
using LetsDate.Database;
using LetsDate.Services.App;
using LetsDate.Services.App.Health;
using LetsDate.Services.Email;
using LetsDate.Services.FileStorage;

// "LetsDate database migrations list" and the like; without a command the application starts.
// Settings such as --DataFolder=/data are for ASP.NET Core only: the parser of the commands refuses some of their values.
var words = args.Any(a => !a.StartsWith("--", StringComparison.Ordinal) || !a.Contains('=')) ? args : [];
var command = CliHelper.Parse(words, options => options.AddDatabaseCliOptions<DbType>(DatabaseCommands.CreateContext));
if (command.Result == CliParseResultType.CliError)
    return 1;

var builder = WebApplication.CreateBuilder(args);

// 1. The host: settings first, because everything else reads them.
// The template with the settings of this version exists in the published application only, see LetsDate.csproj.
if (File.Exists(Path.Combine(builder.Environment.ContentRootPath, "appsettings.template.json")))
    builder.Common().ConfigureAppSettingsPatch();
if (SettingsCheck.FindProblems(builder.Configuration) is { Count: > 0 } problems)
{
    foreach (var problem in problems)
        Console.Error.WriteLine($"The application cannot start: {problem}");
    return 1;
}
builder.Common().ConfigureStandardLogging();
builder.Common().ConfigureListenUrls();

// 2. The services. A new feature adds its line here and its tables to AppDb.
var data = DataFolder.From(builder.Configuration, builder.Environment.ContentRootPath);
builder.Services.AddApi(builder.Configuration);
builder.Services.Common().Cache.AddCache(builder.Configuration);
builder.Services.AddDatabase(builder.Configuration, data);
builder.Services.AddAppServices<AppDb>();
builder.Services.AddFileStorage(builder.Configuration, data);
builder.Services.AddEmail(builder.Configuration);

var app = builder.Build();
app.Services.GetService<IAppSettingsPatchService>()?.LogEntries(app.Logger);
if (command.CliAction != null)
    return await command.CliAction(app.Services);

// 3. The middleware and the endpoints. Every controller needs a login, unless it is on the list in Backend/CLAUDE.md.
app.UseApi();
app.MapControllers().RequireAuthorization();
app.MapHealthEndpoints();
app.MapUnknownPaths();

// 4. What has to be ready before the first request.
try
{
    Directory.CreateDirectory(data.Path);
    app.Services.PrepareFileStorage();
    await app.Services.MigrateDatabaseAsync(app.Logger);
    await app.Services.PrepareJobRunsAsync();
}
catch (Exception ex)
{
    app.Logger.LogCritical(ex, "The application cannot start");
    await app.DisposeAsync(); // writes the log
    return 1;
}
try
{
    await app.Services.GetRequiredService<ICache>().InitializeAsync().WaitAsync(TimeSpan.FromSeconds(5));
}
catch (Exception ex) when (ex is InvalidOperationException or TimeoutException)
{
    // Servers that run keep their requests without the cache, so one that restarts meanwhile has to come back too.
    app.Logger.LogWarning(ex, "The cache does not answer, the application starts without it");
}
app.Common().InitializeHostedJobs();
await app.RunAsync();
return 0;
