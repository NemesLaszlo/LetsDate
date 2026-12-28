using CommonLibraries;
using LetsDate.Services.App.Services.App;
using Microsoft.AspNetCore.Hosting.Server;
using Microsoft.AspNetCore.Hosting.Server.Features;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Storage;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;

namespace LetsDate.Services.App.Services.AppInit;

internal sealed class AppInitService(IAppService app, ICache cache, IServer server, ILogger<AppInitService> log) : IAppInitService
{
    private static readonly TimeSpan cacheTimeout = TimeSpan.FromSeconds(5);

    public void StartupStarting()
    {
        log.LogInformation("LetsDate {Version} starts on {Machine}, instance {InstanceId}", app.Version, Environment.MachineName, app.InstanceId);
        log.LogInformation("Folder: {Folder}, database: {DatabaseType} {DatabaseServer} {DatabaseName}",
            app.Folder, app.DatabaseType, app.DatabaseServer, app.DatabaseName);
    }

    public async Task MigrateDatabaseAsync(IServiceScope scope)
    {
        log.LogInformation("Migrating database");
        var database = scope.ServiceProvider.GetRequiredService<IJobRunDbContext>().Database;

        // This fails at once when the server is away or refuses the login. The lock below would first log a warning with a stack trace,
        // and then fail for the same reason.
        await database.GetService<IRelationalDatabaseCreator>().ExistsAsync();

        await database.MigrateWithLockAsync(log);
        log.LogInformation("Migration complete");
    }

    public async Task InitializeCacheAsync()
    {
        // The other nodes go on working while Redis is away, so a node that restarts meanwhile has to come back too.
        try
        {
            await cache.InitializeAsync().WaitAsync(cacheTimeout);
        }
        catch (Exception ex) when (ex is InvalidOperationException or TimeoutException)
        {
            log.LogWarning(ex, "The cache does not answer, and the application starts without it. Until it is back, what needs the cache fails "
                + "or is slow. Check the server in CacheSettings:RedisCacheSettings:Configuration");
        }
    }

    public void StartupCompleted()
    {
        var addresses = server.Features.Get<IServerAddressesFeature>()?.Addresses ?? [];
        log.LogInformation("The application is ready and listens on {Addresses}", string.Join(", ", addresses));
    }
}
