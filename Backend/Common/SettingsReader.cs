using Microsoft.Extensions.Configuration;

namespace LetsDate.Common;

/// <summary>Reads settings for the checks at the start, which collect every problem as a sentence.</summary>
public static class SettingsReader
{
    /// <summary>Reads a setting that names one of several choices. Unlike the binder it refuses numbers and lists the choices.</summary>
    /// <returns>The choice; the first one when the setting is empty or wrong.</returns>
    public static T ReadChoice<T>(this IConfiguration configuration, string path, ICollection<string> problems) where T : struct, Enum
    {
        var text = configuration[path];
        if (string.IsNullOrWhiteSpace(text))
            return default;
        if (Enum.GetNames<T>().Contains(text, StringComparer.OrdinalIgnoreCase))
            return Enum.Parse<T>(text, ignoreCase: true);
        problems.Add($"{path} is \"{text}\", but it has to be one of {string.Join(", ", Enum.GetNames<T>())}.");
        return default;
    }

    /// <summary>Reads a section, or its defaults when a value has the wrong form.</summary>
    public static T ReadSection<T>(this IConfiguration configuration, string path, ICollection<string> problems) where T : class, new()
    {
        try
        {
            return configuration.GetSection(path).Get<T>() ?? new T();
        }
        catch (InvalidOperationException ex)
        {
            problems.Add(ex.Message);
            return new T();
        }
    }

    /// <summary>Adds a problem for each of these settings that is empty.</summary>
    /// <param name="problems">Gets the sentences.</param>
    /// <param name="because">The setting that makes them necessary, such as <c>FileStorage:Type is "S3"</c>.</param>
    /// <param name="settings">Paths and values.</param>
    public static void Require(this ICollection<string> problems, string because, params (string Path, string? Value)[] settings)
    {
        foreach (var (path, _) in settings.Where(s => string.IsNullOrWhiteSpace(s.Value)))
            problems.Add($"{because}, but {path} is empty.");
    }
}
