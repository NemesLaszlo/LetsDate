using Microsoft.Extensions.DependencyInjection;

namespace LetsDate.Services.App.Services.AppInit;

/// <summary>What the application does once at its start, in this order.</summary>
public interface IAppInitService
{
    /// <summary>Logs what the application uses. One that runs with the wrong folder looks like one that lost its data.</summary>
    void StartupStarting();

    /// <summary>Creates or updates the database. When several nodes start together, one does it and the others wait.</summary>
    Task MigrateDatabaseAsync(IServiceScope scope);

    /// <summary>Connects to the cache. The application also starts when the cache is away.</summary>
    Task InitializeCacheAsync();

    /// <summary>Logs that the application answers, and on which addresses.</summary>
    void StartupCompleted();
}
