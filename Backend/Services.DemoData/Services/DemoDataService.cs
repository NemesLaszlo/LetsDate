using Microsoft.Extensions.Logging;

namespace LetsDate.Services.DemoData.Services;

/// <summary>Makes nothing yet, and says so.</summary>
internal sealed class DemoDataService(ILogger<DemoDataService> log) : IDemoDataService
{
    public Task CreateAsync()
    {
        log.LogWarning("DemoData:Enabled is true, but this version has no demo data yet. The application starts empty");
        return Task.CompletedTask;
    }
}
