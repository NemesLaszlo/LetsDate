using LetsDate.Common;
using LetsDate.Services.DemoData.Services;
using LetsDate.Services.DemoData.Settings;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;

namespace LetsDate.Services.DemoData;

public static class StartupExtensions
{
    /// <summary>Registers what fills the application with invented people, with the section <c>DemoData</c>.</summary>
    public static IServiceCollection AddDemoData(this IServiceCollection services, IConfiguration configuration) =>
        services.Configure<DemoDataSettings>(configuration.GetSection(DemoDataSettings.Section))
            .AddScoped<IDemoDataService, DemoDataService>();

    /// <summary>What is wrong with the settings, one sentence each.</summary>
    /// <param name="configuration">The settings.</param>
    /// <param name="environment">The name of the environment, such as <c>Production</c>.</param>
    public static IEnumerable<string> CheckDemoDataSettings(IConfiguration configuration, string environment)
    {
        var problems = new List<string>();
        var settings = configuration.CheckSection<DemoDataSettings>(DemoDataSettings.Section, problems);
        if (settings.Enabled && environment is not ("Development" or "Demo"))
            problems.Add($"{DemoDataSettings.Section}:{nameof(DemoDataSettings.Enabled)} is true, but the environment is \"{environment}\". The password "
                + "of the invented people is public, so they are made only in the environments Development and Demo.");
        return problems;
    }

    /// <summary>Makes the demo data if <c>DemoData:Enabled</c> says so. After the migration, and before the first request.</summary>
    public static async Task CreateDemoDataAsync(this IServiceProvider services)
    {
        if (!services.GetRequiredService<IOptions<DemoDataSettings>>().Value.Enabled)
            return;
        await using var scope = services.CreateAsyncScope();
        await scope.ServiceProvider.GetRequiredService<IDemoDataService>().CreateAsync();
    }
}
