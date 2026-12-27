using LetsDate.Services.App.Health;
using LetsDate.Services.App.Jobs;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace LetsDate.Services.App;

public static class Startup
{
    /// <summary>Registers the health checks of the database and the cache, the version, and the claims of scheduled jobs.</summary>
    /// <typeparam name="TDb">The context of the application.</typeparam>
    public static IServiceCollection AddAppServices<TDb>(this IServiceCollection services) where TDb : IAppDbContext
    {
        services.TryAddSingleton(TimeProvider.System);
        services.AddScoped<IAppDbContext>(s => s.GetRequiredService<TDb>());
        services.AddSingleton<JobRunService>();
        services.AddSingleton<IJobRunService>(s => s.GetRequiredService<JobRunService>());
        services.AddSingleton<Readiness>();
        services.AddHealthChecks()
            .AddReadyCheck<DatabaseHealthCheck>("database")
            .AddOptionalReadyCheck<CacheHealthCheck>("cache");
        services.AddControllers().AddApplicationPart(typeof(Startup).Assembly);
        return services;
    }

    /// <summary>Names a scheduled job that one server at a time does, see <see cref="IJobRunService"/>.</summary>
    public static IServiceCollection AddJobRun(this IServiceCollection services, string job) => services.AddSingleton(new JobName(job));

    /// <summary>Inserts the rows of these jobs. Call it after the migration.</summary>
    public static Task PrepareJobRunsAsync(this IServiceProvider services, CancellationToken cancelToken = default) =>
        services.GetRequiredService<JobRunService>().InsertRowsAsync(cancelToken);
}
