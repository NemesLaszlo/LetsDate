namespace LetsDate;

/// <summary>Finds the folder with the settings, from which the data folder starts too.</summary>
internal static class ContentRoot
{
    /// <returns>
    /// The folder of the published application, or null to leave it to ASP.NET Core. That takes the folder in which the application
    /// was started: right for "dotnet run", but a service or a script would start without its settings and with a new, empty database.
    /// </returns>
    public static string? Find(string[] args)
    {
        var chosen = new ConfigurationBuilder().AddEnvironmentVariables("DOTNET_").AddEnvironmentVariables("ASPNETCORE_").AddCommandLine(args)
            .Build()[WebHostDefaults.ContentRootKey];
        // Only the published application has the template, see LetsDate.csproj.
        return chosen == null && File.Exists(Path.Combine(AppContext.BaseDirectory, "appsettings.template.json")) ? AppContext.BaseDirectory : null;
    }
}
