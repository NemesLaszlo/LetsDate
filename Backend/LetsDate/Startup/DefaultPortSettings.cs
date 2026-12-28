namespace LetsDate.Startup;

/// <summary>
/// The container image of ASP.NET Core sets ASPNETCORE_HTTP_PORTS. The web server uses the ports only when no address is set, and otherwise
/// warns at every start that it ignores them.
/// </summary>
internal static class DefaultPortSettings
{
    /// <summary>Clears the ports when <c>HttpSettings:Urls</c> has an address, which then decides alone where the application listens.</summary>
    public static void ClearWhenUrlsAreConfigured(IWebHostBuilder webHost, IConfiguration config)
    {
        var urls = config.GetSection("HttpSettings:Urls").Get<string[]>() ?? [];
        if (urls.All(string.IsNullOrWhiteSpace))
            return;

        webHost.UseSetting(WebHostDefaults.HttpPortsKey, "");
        webHost.UseSetting(WebHostDefaults.HttpsPortsKey, "");
    }
}
