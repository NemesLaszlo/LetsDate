using System.ComponentModel.DataAnnotations;
using LetsDate.Common.Settings;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace LetsDate.Common;

public static class StartupExtensions
{
    /// <summary>
    /// Registers the sections <c>PhotoSettings</c>, <c>ChatSettings</c>, <c>SafetySettings</c>, <c>ProfileSettings</c> and <c>DemoData</c>.
    /// The features read them through <c>IOptionsMonitor</c>.
    /// </summary>
    public static IServiceCollection AddFeatureSettings(this IServiceCollection services, IConfiguration configuration) =>
        services.Configure<PhotoSettings>(configuration.GetSection(PhotoSettings.Section))
            .Configure<ChatSettings>(configuration.GetSection(ChatSettings.Section))
            .Configure<SafetySettings>(configuration.GetSection(SafetySettings.Section))
            .Configure<ProfileSettings>(configuration.GetSection(ProfileSettings.Section))
            .Configure<DemoDataSettings>(configuration.GetSection(DemoDataSettings.Section));

    /// <summary>What is wrong with the settings, one sentence each.</summary>
    /// <param name="configuration">The settings.</param>
    /// <param name="environment">The name of the environment, such as <c>Production</c>.</param>
    public static IEnumerable<string> CheckFeatureSettings(IConfiguration configuration, string environment)
    {
        var problems = new List<string>();
        check<PhotoSettings>(PhotoSettings.Section);
        check<ChatSettings>(ChatSettings.Section);
        check<SafetySettings>(SafetySettings.Section);
        check<ProfileSettings>(ProfileSettings.Section);
        if (check<DemoDataSettings>(DemoDataSettings.Section).Enabled && environment is not ("Development" or "Demo"))
            problems.Add($"{DemoDataSettings.Section}:{nameof(DemoDataSettings.Enabled)} is true, but the environment is \"{environment}\". The password "
                + "of the invented people is public, so they are made only in the environments Development and Demo.");
        return problems;

        T check<T>(string section) where T : class, new()
        {
            var settings = configuration.ReadSection<T>(section, problems);
            var broken = new List<ValidationResult>();
            Validator.TryValidateObject(settings, new ValidationContext(settings), broken, validateAllProperties: true);
            problems.AddRange(broken.Select(b => b.ErrorMessage!));
            return settings;
        }
    }
}
