using Microsoft.Extensions.Diagnostics.HealthChecks;

namespace LetsDate.Services.FileStorage.Services;

internal sealed class FileStoreHealthCheck(IFileStore files) : IHealthCheck
{
    public async Task<HealthCheckResult> CheckHealthAsync(HealthCheckContext context, CancellationToken cancellationToken = default)
    {
        await files.CheckAsync(cancellationToken);
        return HealthCheckResult.Healthy();
    }
}
