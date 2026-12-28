using CommonLibraries;
using CommonLibraries.AspNetCore.Cli;
using CommonLibraries.AspNetCore.Services.AppSettingsPatch;
using LetsDate.Authorization;
using LetsDate.Common;
using LetsDate.Common.Settings;
using LetsDate.Database;
using LetsDate.Filters;
using LetsDate.Services.App;
using LetsDate.Services.App.Services.AppInit;
using LetsDate.Services.App.Services.Health;
using LetsDate.Services.Chat;
using LetsDate.Services.Chat.Hubs;
using LetsDate.Services.DemoData;
using LetsDate.Services.Email;
using LetsDate.Services.FileStorage;
using LetsDate.Services.Members;
using LetsDate.Services.Members.Filters;
using LetsDate.Services.Safety;
using LetsDate.Startup;
using Microsoft.AspNetCore.Mvc;

namespace LetsDate;

public class Program
{
    private const string FrontendFolder = "Frontend";

    public static async Task<int> Main(string[] args)
    {
        // read the command line: "LetsDate database migrations list" runs a command, and without one the web application starts.
        // A setting without a value, such as "--Name=", is left out, because the parser would refuse it
        var command = CliHelper.Parse([.. args.Where(arg => !arg.EndsWith('='))],
            cli => cli.AddDatabaseCliOptions<InternalDbType>(AppDbFactory.CreateForCommand));
        if (command.Result == CliParseResultType.CliError)
            return 1;

        // decide what to run, and what has to be initialized for it
        var startupInfo = command.CliAction == null ? StartupInfo.RunWebApp() : StartupInfo.RunCli(command.CliAction);

        WebApplication? app = null;
        try
        {
            app = createApp(args, startupInfo.InitFlags);
            await initApp(app, startupInfo.InitFlags);
            return await startupInfo.Action(app);
        }
        catch (Exception ex) when (ex is not HostAbortedException) // "dotnet ef" ends the program with this one
        {
            return await StartFailure.ReportAsync(app, ex);
        }
    }

    /// <summary>Reads the settings and registers all services. Nothing connects to anything here.</summary>
    private static WebApplication createApp(string[] args, InitFlag[] initFeatures)
    {
        // the published application finds its settings from wherever it is started. Only that one has the template
        var isPublished = File.Exists(Path.Combine(AppContext.BaseDirectory, "appsettings.template.json"));
        var builder = WebApplication.CreateBuilder(new WebApplicationOptions
        {
            // settings count after a restart, so a half-finished edit does not reach an application that is in use
            Args = ["--hostBuilder:reloadConfigOnChange=false", .. args],
            ContentRootPath = isPublished ? AppContext.BaseDirectory : null
        });
        // relative paths in the settings start in the folder of the application
        Directory.SetCurrentDirectory(builder.Environment.ContentRootPath);

        // add the settings that a new version brought to appsettings.json
        if (isPublished)
            builder.Common().ConfigureAppSettingsPatch();
        // stop here when a setting is wrong
        SettingsCheck.ThrowIfWrong(builder.Configuration, builder.Environment);
        if (initFeatures.Contains(InitFlag.ListenUrls))
        {
            builder.Common().ConfigureListenUrls();
            DefaultPortSettings.ClearWhenUrlsAreConfigured(builder.WebHost, builder.Configuration);
        }
        builder.Common().ConfigureStandardLogging();

        var initStarted = DateTime.UtcNow;

        #region ConfigureServices

        var services = builder.Services;
        var config = builder.Configuration;
        var env = builder.Environment;

        // add database
        var database = services.AddDatabase(config);
        // add cache
        services.Common().Cache.AddCache(config);
        // add all common services
        services.Common().AddBaseServices();
        // add the settings that several features read
        services.AddFeatureSettings(config);
        // add app service
        services.AddAppService<AppDb>(initStarted, database.Type, database.Server, database.Name, env);
        // add file storage
        services.AddFileStorage(config);
        // add email
        services.AddEmail(config);
        // add members: profiles, photos, likes and blocks
        services.AddMembers<AppDb>();
        // add chat
        services.AddChat<AppDb>(config);
        // add reports and moderation
        services.AddSafety<AppDb>();
        // add demo data
        services.AddDemoData();

        // add security headers
        services.Common().AddSecurityHeaders(config);
        // add cors
        services.Common().AddCors(cors => cors.SetDefault(config));
        // add a policy for each permission
        services.AddPermissionPolicies();
        // add swagger. The build adds the texts of the endpoints only when it finds a lambda here
        if (config.GetValue<bool>("Swagger:Enabled"))
            services.AddOpenApi(options => OpenApiSetup.Configure(options));

        // add controllers. The filters answer all errors in one form, so [ApiController] must not do it first
        services.AddMvc(mvc =>
        {
            mvc.Filters.Add<ActiveMemberFilter>();
            mvc.Filters.Add<RetryAfterFilter>();
        }).AddJsonOptions(options => JsonSetup.Configure(options.JsonSerializerOptions));
        services.ConfigureHttpJsonOptions(options => JsonSetup.Configure(options.SerializerOptions));
        services.Configure<ApiBehaviorOptions>(options =>
        {
            options.SuppressModelStateInvalidFilter = true;
            options.SuppressMapClientErrors = true;
        });
        var detailedExceptions = config.GetValue<bool>("UseDetailedExceptions");
        services.Common().AddMvcFilters(filters => filters
            .SetUnhandledExceptionHandler(ex => ErrorAnswers.For(ex, detailedExceptions))
            .SetInvalidInputHandler((_, state) => ErrorAnswers.ForInvalidInput(state)));

        // add frontend. The names of its files hold a hash of their content, so a browser may keep them
        services.Common().AddFrontend(frontend =>
        {
            frontend.RootFolder = FrontendFolder;
            frontend.CacheFor = TimeSpan.FromDays(365);
        });

        #endregion

        return builder.Build();
    }

    /// <summary>Does what has to be done before the first request. The flags say which parts are needed.</summary>
    private static async Task initApp(WebApplication app, InitFlag[] initFeatures)
    {
        #region InitApp

        if (initFeatures.Contains(InitFlag.CoreDependencies))
        {
            using var scope = app.Services.CreateScope();
            var appInitService = scope.ServiceProvider.GetRequiredService<IAppInitService>();

            // log what the application uses
            scope.ServiceProvider.GetService<IAppSettingsPatchService>()?.LogEntries(app.Logger);
            appInitService.StartupStarting();
            MultiNodeAdvice.Log(app.Configuration, app.Logger);

            // create the folder for files
            app.Services.PrepareFileStorage();
            // migrate database
            await appInitService.MigrateDatabaseAsync(scope);
            // initialize cache
            await appInitService.InitializeCacheAsync();
            // create the demo data, if it is switched on
            await app.Services.CreateDemoDataAsync();
        }

        #endregion

        #region Middlewares

        if (initFeatures.Contains(InitFlag.MiddleWares))
        {
            // security headers come first, so every answer has them, also an error and a file
            app.Common().UseSecurityHeaders();
            app.UseErrorAnswers();

            // serve frontend files
            var hasFrontend = app.Environment.WebRootFileProvider.GetFileInfo($"{FrontendFolder}/index.html").Exists;
            if (hasFrontend)
                app.Common().UseFrontend();
            else
                app.Logger.LogInformation("There is no built frontend in wwwroot/{Folder}, so only the API is served", FrontendFolder);

            // swagger
            if (app.Configuration.GetValue<bool>("Swagger:Enabled"))
            {
                app.MapOpenApi().AllowAnonymous();
                app.UseSwaggerUI(page => page.SwaggerEndpoint("/openapi/v1.json", "LetsDate"));
            }

            app.UseRouting();
            app.Common().UseCors();
            app.UseAuthorization();

            // every controller needs a login, unless it is on the list of public endpoints in Backend/CLAUDE.md
            app.MapControllers().RequireAuthorization();
            app.MapChatHub();
            app.MapHealthEndpoints();

            // what nothing above knows: an error below the paths of the server, otherwise the page of the frontend
            app.MapUnknownServerPaths();
            if (hasFrontend)
                app.MapFrontendFallback().AllowAnonymous();
        }

        #endregion
    }
}
