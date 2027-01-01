using CommonLibraries;
using Microsoft.Extensions.Diagnostics.HealthChecks;

namespace LetsDate.Services.App.Services.Health;

internal sealed class CacheHealthCheck(ICache cache) : IHealthCheck
{
    public async Task<HealthCheckResult> CheckHealthAsync(HealthCheckContext context, CancellationToken cancellationToken = default)
    {
        await cache.GetArrayAsync<string>("health-check", cancellationToken).WaitAsync(cancellationToken);
        return HealthCheckResult.Healthy();
    }
}
