using LetsDate.Common;

namespace LetsDate;

/// <summary>Finds settings that contradict each other, before anything uses them.</summary>
internal static class SettingsCheck
{
    /// <summary>The caches that the application allows. A database would be slower than what it caches.</summary>
    private enum CacheChoice
    {
        InMemory,
        Redis
    }

    /// <returns>One sentence for each problem, without secrets.</returns>
    public static IReadOnlyList<string> FindProblems(IConfiguration configuration) =>
    [
        .. checkUrls(configuration),
        .. Database.Startup.CheckDatabaseSettings(configuration),
        .. checkCache(configuration),
        .. Services.FileStorage.Startup.CheckFileStorageSettings(configuration),
        .. Services.Email.Startup.CheckEmailSettings(configuration)
    ];

    private static IEnumerable<string> checkUrls(IConfiguration configuration)
    {
        const string setting = "HttpSettings:Urls";
        foreach (var url in configuration.GetSection(setting).Get<string[]>() ?? [])
            // "+" and "*" stand for all addresses of the computer, and are no host names.
            if (!Uri.TryCreate(url.Replace("//+", "//any").Replace("//*", "//any"), UriKind.Absolute, out var parsed)
                || parsed.Scheme != Uri.UriSchemeHttp && parsed.Scheme != Uri.UriSchemeHttps)
                yield return $"{setting} has \"{url}\", but an address looks like http://localhost:5100.";
    }

    private static List<string> checkCache(IConfiguration configuration)
    {
        var problems = new List<string>();
        var type = configuration.ReadChoice<CacheChoice>("CacheSettings:Type", problems);
        const string redis = "CacheSettings:RedisCacheSettings:Configuration";
        if (type == CacheChoice.Redis)
            problems.Require("CacheSettings:Type is \"Redis\"", (redis, configuration[redis]));
        return problems;
    }
}
