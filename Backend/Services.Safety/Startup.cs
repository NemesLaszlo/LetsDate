using LetsDate.Common;
using LetsDate.Services.Members.Services.OwnData;
using LetsDate.Services.Safety.Services.Moderation;
using LetsDate.Services.Safety.Services.OwnData;
using LetsDate.Services.Safety.Settings;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace LetsDate.Services.Safety;

public static class StartupExtensions
{
    /// <summary>Registers the reports, and what moderators do with them and with members. Needs the members and the chat.</summary>
    /// <typeparam name="TDb">The context of the application.</typeparam>
    /// <param name="services">The services.</param>
    /// <param name="configuration">With the section <c>SafetySettings</c>.</param>
    public static IServiceCollection AddSafety<TDb>(this IServiceCollection services, IConfiguration configuration) where TDb : ISafetyDbContext
    {
        // The settings and the tables
        services.Configure<SafetySettings>(configuration.GetSection(SafetySettings.Section));
        services.AddScoped<ISafetyDbContext>(s => s.GetRequiredService<TDb>());

        // What moderators do with members
        services.AddScoped<IModerationMemberService, ModerationMemberService>();

        // The part of the reports in the download of one's own data
        services.AddScoped<IOwnDataPart, OwnDataPart>();

        return services;
    }

    /// <summary>What is wrong with the settings, one sentence each.</summary>
    public static IEnumerable<string> CheckSafetySettings(IConfiguration configuration)
    {
        var problems = new List<string>();
        configuration.CheckSection<SafetySettings>(SafetySettings.Section, problems);
        return problems;
    }
}
