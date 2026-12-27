using LetsDate.Services.App.Jobs;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Diagnostics.HealthChecks;

namespace LetsDate.Services.App.Health;

/// <summary>Reads from a table. A plain connection would also succeed on an empty database, and SQLite would create one.</summary>
internal sealed class DatabaseHealthCheck(IJobRunDbContext db) : IHealthCheck
{
    public async Task<HealthCheckResult> CheckHealthAsync(HealthCheckContext context, CancellationToken cancellationToken = default)
    {
        await db.JobRuns.AnyAsync(cancellationToken);
        return HealthCheckResult.Healthy();
    }
}
