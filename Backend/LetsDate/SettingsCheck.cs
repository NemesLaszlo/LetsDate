using CommonLibraries.AspNetCore.Cors.Settings;
using CommonLibraries.AspNetCore.SecurityHeaders;
using CommonLibraries.Core.Helpers;
using LetsDate.Common;

namespace LetsDate;

/// <summary>Finds settings that contradict each other or have the wrong form, before anything uses them.</summary>
internal static class SettingsCheck
{
    /// <summary>The caches that the application allows. A database would be slower than what it caches.</summary>
    private enum CacheChoice
    {
        InMemory,
        Redis
    }

    /// <param name="configuration">The settings.</param>
    /// <param name="environment">The name of the environment, such as <c>Production</c>.</param>
    /// <returns>One sentence for each problem, without secrets.</returns>
    public static IReadOnlyList<string> FindProblems(IConfiguration configuration, string environment) =>
    [
        .. checkHttp(configuration),
        .. Database.Startup.CheckDatabaseSettings(configuration),
        .. checkCache(configuration),
        .. Services.FileStorage.Startup.CheckFileStorageSettings(configuration),
        .. Services.Email.Startup.CheckEmailSettings(configuration),
        .. Common.Startup.CheckFeatureSettings(configuration, environment)
    ];

    private static List<string> checkHttp(IConfiguration configuration)
    {
        var problems = new List<string>();
        configuration.ReadSection<SecurityHeadersSettings>("SecurityHeaders", problems);
        foreach (var url in configuration.ReadSection<HttpSettings>("HttpSettings", problems).Urls)
            // "+" and "*" stand for all addresses of the computer, and are no host names.
            if (!Uri.TryCreate(url.Replace("//+", "//any").Replace("//*", "//any"), UriKind.Absolute, out var parsed)
                || parsed.Scheme != Uri.UriSchemeHttp && parsed.Scheme != Uri.UriSchemeHttps)
                problems.Add($"HttpSettings:Urls has \"{url}\", but an address looks like http://localhost:8080.");
        return problems;
    }

    private static List<string> checkCache(IConfiguration configuration)
    {
        var problems = new List<string>();
        var type = configuration.ReadChoice<CacheChoice>("CacheSettings:Type", problems);
        const string redis = "CacheSettings:RedisCacheSettings:Configuration";
        const string size = "CacheSettings:InMemoryCacheSettings:MaxCacheSize";
        if (type == CacheChoice.Redis)
            problems.Require("CacheSettings:Type is \"Redis\"", (redis, configuration[redis]));
        else if (configuration[size] is { } text && !string.IsNullOrWhiteSpace(text) && !isSize(text))
            problems.Add($"{size} has to be a size with its unit, such as 500kb, 50mb or 1gb.");
        return problems;
    }

    private static bool isSize(string text)
    {
        try
        {
            SizeHelper.GetSize(text);
            return true;
        }
        catch (FormatException)
        {
            return false;
        }
    }

    /// <summary>The section that CommonLibraries reads.</summary>
    private sealed class HttpSettings
    {
        public string[] Urls { get; set; } = [];

        public CorsHeaders Cors { get; set; } = new();
    }
}
