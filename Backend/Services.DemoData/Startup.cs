using LetsDate.Common.Settings;
using LetsDate.Services.DemoData.Services;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;

namespace LetsDate.Services.DemoData;

public static class StartupExtensions
{
    /// <summary>Registers what fills the application with invented people.</summary>
    public static IServiceCollection AddDemoData(this IServiceCollection services) => services.AddScoped<IDemoDataService, DemoDataService>();

    /// <summary>Makes the demo data if <c>DemoData:Enabled</c> says so. After the migration, and before the first request.</summary>
    public static async Task CreateDemoDataAsync(this IServiceProvider services)
    {
        if (!services.GetRequiredService<IOptions<DemoDataSettings>>().Value.Enabled)
            return;
        await using var scope = services.CreateAsyncScope();
        await scope.ServiceProvider.GetRequiredService<IDemoDataService>().CreateAsync();
    }
}
