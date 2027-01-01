using CommonLibraries;
using LetsDate.Services.App.Services.AppInit;

namespace LetsDate.Startup;

/// <summary>What the command line asks for: what to initialize, and what to do then.</summary>
internal sealed class StartupInfo
{
    private StartupInfo(InitFlag[] initFlags, Func<WebApplication, Task<int>> action)
    {
        InitFlags = initFlags;
        Action = action;
    }

    public InitFlag[] InitFlags { get; }

    /// <summary>Returns the exit code of the program.</summary>
    public Func<WebApplication, Task<int>> Action { get; }

    public static StartupInfo RunWebApp() => new(Enum.GetValues<InitFlag>(), async app =>
    {
        await app.StartAsync();

        // The jobs start after the addresses. A node that cannot listen would otherwise claim a run and then end.
        app.Common().InitializeHostedJobs();
        app.Services.GetRequiredService<IAppInitService>().StartupCompleted();

        await app.WaitForShutdownAsync();
        await app.DisposeAsync();
        return 0;
    });

    /// <summary>A command does its work and ends. It must not migrate the database: it may be there to look at the state before that.</summary>
    public static StartupInfo RunCli(Func<IServiceProvider, Task<int>> command) => new([], async app =>
    {
        var exitCode = await command(app.Services);
        await app.DisposeAsync();
        return exitCode;
    });
}
