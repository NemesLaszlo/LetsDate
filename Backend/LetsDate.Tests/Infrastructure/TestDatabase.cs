using LetsDate.Database;
using LetsDate.Services.App;
using LetsDate.Services.App.Services.Jobs;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging.Abstractions;

namespace LetsDate.Tests.Infrastructure;

/// <summary>What a test does with a database of any engine.</summary>
public static class TestDatabase
{
    /// <summary>The claims as one server has them: services and connections of its own, and a clock.</summary>
    internal static JobRunService JobRunsOf(DatabaseConnection database, TimeProvider clock) => new(
        new ServiceCollection().AddScoped<IJobRunDbContext>(_ => AppDbFactory.Create(database)).BuildServiceProvider()
            .GetRequiredService<IServiceScopeFactory>(),
        clock, NullLogger<JobRunService>.Instance);
}
