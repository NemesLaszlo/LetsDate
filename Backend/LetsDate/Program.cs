using CommonLibraries;
using CommonLibraries.AspNetCore.Cli;
using CommonLibraries.AspNetCore.Services.AppSettingsPatch;
using LetsDate;
using LetsDate.Common;
using LetsDate.Database;
using LetsDate.Services.App;
using LetsDate.Services.App.Services.Health;
using LetsDate.Services.Chat;
using LetsDate.Services.Chat.Hubs;
using LetsDate.Services.DemoData;
using LetsDate.Services.Email;
using LetsDate.Services.FileStorage;
using LetsDate.Services.Members;
using LetsDate.Services.Safety;
using Microsoft.AspNetCore.Hosting.Server;
using Microsoft.AspNetCore.Hosting.Server.Features;

// 1. THE COMMAND LINE
// "LetsDate database migrations list" and the like. Without a command the application starts.
// Until CommonLibraries is fixed: its parser refuses some values of settings such as --DataFolder=, so it gets the arguments only when
// there is more than settings.
var words = args.Any(a => !a.StartsWith("--", StringComparison.Ordinal) || !a.Contains('=')) ? args : [];
var command = CliHelper.Parse(words, options => options.AddDatabaseCliOptions<DbType>(DatabaseCommands.CreateContext));
if (command.Result == CliParseResultType.CliError)
    return 1;

// Everything that can fail before the first request is in this block, and ends in one line that names the step.
var step = "settings";
WebApplication? app = null;
try
{
    // 2. THE HOST
    // Changes of appsettings.json count after a restart, as the file says. ASP.NET Core would take them at once and without the checks
    // below, so a half-finished edit could reach an application that is in use.
    var builder = WebApplication.CreateBuilder(new WebApplicationOptions
    {
        Args = ["--hostBuilder:reloadConfigOnChange=false", .. args],
        ContentRootPath = ContentRoot.Find(args)
    });
    // Adds the settings that a new version brought to appsettings.json. First of all, because everything else reads them.
    // Until CommonLibraries is fixed: without a template it logs an error, and only the published application has one, see LetsDate.csproj.
    if (File.Exists(Path.Combine(builder.Environment.ContentRootPath, "appsettings.template.json")))
        builder.Common().ConfigureAppSettingsPatch();
    // Finds wrong settings. Before the services, which would take a default for a value that they cannot read, or fail with a message
    // that does not name the setting.
    if (SettingsCheck.FindProblems(builder.Configuration, builder.Environment.EnvironmentName) is { Count: > 0 } problems)
    {
        foreach (var problem in problems)
            Console.Error.WriteLine($"The application cannot start: {problem}");
        return 1;
    }
    // The addresses of HttpSettings:Urls.
    var ignoredUrls = configureAddresses(builder);
    // The log, as the section Serilog says.
    builder.Common().ConfigureStandardLogging();
    // As a Windows service: tells Windows that the application runs, and stops it when Windows says so. By hand it does nothing.
    builder.Host.UseWindowsService();
    // As a systemd service on Linux: tells systemd when the application answers and when it stops. By hand it does nothing.
    builder.Host.UseSystemd();

    // 3. THE SERVICES
    step = "services";
    var data = DataFolder.From(builder.Configuration, builder.Environment.ContentRootPath);
    // The database: AppDb, for the engine in the settings.
    builder.Services.AddDatabase(builder.Configuration, data);
    // The cache: in memory or Redis.
    builder.Services.Common().Cache.AddCache(builder.Configuration);
    // The id of a request, which connects an error with its lines in the log, and actions for the end of the application.
    builder.Services.Common().AddBaseServices();
    // The limits and switches of the features, which more than one of them reads.
    builder.Services.AddFeatureSettings(builder.Configuration);
    // Health checks, what the frontend asks first, and the claims that let one server do a scheduled job.
    builder.Services.AddAppServices<AppDb>();
    // The files of the members: a folder or a store in the cloud.
    builder.Services.AddFileStorage(builder.Configuration, data);
    // Mail over SMTP.
    builder.Services.AddEmail(builder.Configuration);
    // From here on, each feature uses those above it and never one below.
    // The members: profiles, photos, who sees whom, Discover, likes, blocks, and the download of one's own data.
    builder.Services.AddMembers<AppDb>();
    // The chat, and SignalR to show what is new at once. With Redis, all servers send through it.
    builder.Services.AddChat<AppDb>(builder.Configuration);
    // Reports, and what moderators do with them.
    builder.Services.AddSafety<AppDb>();
    // Invented people, for looking around.
    builder.Services.AddDemoData();
    // A new feature adds its line here, and its tables to AppDb.
    // Controllers, errors, security headers, CORS, the frontend and the description of the API.
    builder.Services.AddApi(builder.Configuration);
    app = builder.Build();

    // 4. THE START
    // The update of the settings ran before there was a log.
    app.Services.GetService<IAppSettingsPatchService>()?.LogEntries(app.Logger);
    // A command does its work and ends here. It must not migrate: it may be there to look at the state before that.
    if (command.CliAction != null)
        return await command.CliAction(app.Services);
    logSettings(app, data, ignoredUrls);
    // The folder for the files. Before the database, because it is quick and changes nothing that others use.
    step = "file store";
    app.Services.PrepareFileStorage();
    // The tables. Under a lock, so of several servers that start together one does it and the others wait.
    step = "database";
    await app.Services.MigrateDatabaseAsync(app.Logger);
    // Only when DemoData:Enabled is true.
    step = "demo data";
    await app.Services.CreateDemoDataAsync();
    step = "cache";
    await prepareCacheAsync(app);
    // Creates the jobs, so one that cannot be created is not taken for a wrong address below. They do not run yet.
    step = "jobs";
    app.Services.GetServices<IHostedService>();

    // 5. THE MIDDLEWARE AND THE ENDPOINTS
    step = "endpoints";
    // Headers, errors, the frontend and access. The order is explained there.
    app.UseApi();
    // Every controller needs a login, unless it is on the list in Backend/CLAUDE.md. Each also names the permission it needs.
    app.MapControllers().RequireAuthorization();
    // The live chat, with the transports in the settings.
    app.MapChatHub();
    // For the platform: /health/live and /health/ready.
    app.MapHealthEndpoints();
    // Last, because it takes what nothing above knows.
    app.MapUnknownPaths();

    // From here on the application answers.
    step = "addresses";
    await app.StartAsync();
    // Starts the schedules. After the addresses: a server that cannot listen would otherwise claim a run and then end.
    step = "jobs";
    app.Common().InitializeHostedJobs();
}
catch (Exception ex) when (ex is not HostAbortedException) // tools that only want the services stop the program with this one
{
    var reason = StartFailure.Describe(step, ex);
    if (app == null)
    {
        Console.Error.WriteLine(reason); // there is no log yet
        return 1;
    }
    app.Logger.LogCritical("{Reason}", reason);
    app.Logger.LogDebug(ex, "The details");
    await app.DisposeAsync(); // writes the rest of the log
    return 1;
}

await using (app)
{
    var addresses = app.Services.GetRequiredService<IServer>().Features.Get<IServerAddressesFeature>()?.Addresses ?? [];
    app.Logger.LogInformation("The application is ready and listens on {Addresses}", string.Join(", ", addresses));
    await app.WaitForShutdownAsync();
}
return 0;

// Returns the addresses from --urls or ASPNETCORE_URLS, if there are any that do not count.
static string? configureAddresses(WebApplicationBuilder builder)
{
    if (!builder.Configuration.GetSection("HttpSettings:Urls:0").Exists())
        return null;
    var ignored = builder.Configuration[WebHostDefaults.ServerUrlsKey];
    builder.Common().ConfigureListenUrls();
    // The images of Microsoft always set ASPNETCORE_HTTP_PORTS, and ASP.NET Core would warn about it at every start.
    builder.WebHost.UseSetting(WebHostDefaults.HttpPortsKey, "");
    return ignored;
}

// Says what the application uses. An application that runs with the wrong folder looks like one that lost its data.
static void logSettings(WebApplication app, DataFolder data, string? ignoredUrls)
{
    var file = app.Environment.ContentRootFileProvider.GetFileInfo("appsettings.json");
    app.Logger.LogInformation("Settings: {SettingsFile}, data folder: {DataFolder}, database: {DatabaseType}",
        file.Exists ? file.PhysicalPath : $"no appsettings.json in {app.Environment.ContentRootPath}", data.Path,
        app.Services.GetRequiredService<DatabaseConnection>().Type);
    if (!string.IsNullOrEmpty(ignoredUrls))
        app.Logger.LogWarning("The addresses {Urls} from --urls or ASPNETCORE_URLS are not used, because HttpSettings:Urls is set. The "
            + "application may not answer where you expect it. Write the addresses into HttpSettings:Urls, or remove the other setting",
            ignoredUrls);
}

// Connects to the cache. Servers that run keep their requests without it, so one that restarts meanwhile has to come back too.
static async Task prepareCacheAsync(WebApplication app)
{
    try
    {
        await app.Services.GetRequiredService<ICache>().InitializeAsync().WaitAsync(TimeSpan.FromSeconds(5));
    }
    catch (Exception ex) when (ex is InvalidOperationException or TimeoutException)
    {
        app.Logger.LogWarning(ex, "The cache does not answer, and the application starts without it. Until it is back, what needs the cache "
            + "fails or is slow. Check the server in CacheSettings:RedisCacheSettings:Configuration");
    }
}
