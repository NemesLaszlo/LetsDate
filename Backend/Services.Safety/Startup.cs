using LetsDate.Common;
using LetsDate.Services.Safety.Services.CleanUp;
using LetsDate.Services.Safety.Services.Moderation;
using LetsDate.Services.Safety.Services.OwnData;
using LetsDate.Services.Safety.Services.Reports;
using LetsDate.Services.Safety.Settings;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace LetsDate.Services.Safety;

public static class Startup
{
    /// <summary>Registers the reports, and what moderators do with them and with members. Needs the members and the chat.</summary>
    /// <typeparam name="TDb">The context of the application.</typeparam>
    /// <param name="services">The services.</param>
    /// <param name="configuration">With the section <c>SafetySettings</c>.</param>
    public static IServiceCollection AddSafety<TDb>(this IServiceCollection services, IConfiguration configuration) where TDb : ISafetyDbContext =>
        services.Configure<SafetySettings>(configuration.GetSection(SafetySettings.Section))
            .AddScoped<ISafetyDbContext>(s => s.GetRequiredService<TDb>())
            .AddReports()
            .AddModeration()
            .AddOwnData()
            .AddCleanUp();

    /// <summary>What is wrong with the settings, one sentence each.</summary>
    public static IEnumerable<string> CheckSafetySettings(IConfiguration configuration)
    {
        var problems = new List<string>();
        configuration.CheckSection<SafetySettings>(SafetySettings.Section, problems);
        return problems;
    }
}
