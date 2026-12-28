using LetsDate.Services.App.Services.Health;
using LetsDate.Services.App.Services.Jobs;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace LetsDate.Services.App;

public static class Startup
{
    /// <summary>Registers the health checks of the database and the cache, the version, and the claims of scheduled jobs.</summary>
    /// <typeparam name="TDb">The context of the application.</typeparam>
    public static IServiceCollection AddAppServices<TDb>(this IServiceCollection services) where TDb : IJobRunDbContext
    {
        services.TryAddSingleton(TimeProvider.System);
        services.AddScoped<IJobRunDbContext>(s => s.GetRequiredService<TDb>());
        services.AddSingleton<IJobRunService, JobRunService>();
        services.AddSingleton<Readiness>();
        services.AddHealthChecks()
            .AddReadyCheck<DatabaseHealthCheck>("database")
            .AddOptionalReadyCheck<CacheHealthCheck>("cache");
        return services;
    }
}
