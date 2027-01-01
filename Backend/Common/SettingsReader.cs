using System.ComponentModel;
using System.ComponentModel.DataAnnotations;
using System.Reflection;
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

    /// <summary>Reads a section, or its defaults when a value has the wrong form. Each of those gets a sentence, without the value.</summary>
    public static T ReadSection<T>(this IConfiguration configuration, string path, ICollection<string> problems) where T : class, new()
    {
        var section = configuration.GetSection(path);
        var wrong = findWrongForms(section, typeof(T)).ToArray();
        foreach (var problem in wrong)
            problems.Add(problem);
        return wrong.Length > 0 ? new T() : section.Get<T>() ?? new T();
    }

    /// <summary>Reads a section like <see cref="ReadSection"/>, and also checks the rules that stand on its properties.</summary>
    public static T CheckSection<T>(this IConfiguration configuration, string path, ICollection<string> problems) where T : class, new()
    {
        var settings = configuration.ReadSection<T>(path, problems);
        var broken = new List<ValidationResult>();
        Validator.TryValidateObject(settings, new ValidationContext(settings), broken, validateAllProperties: true);
        foreach (var rule in broken)
            problems.Add(rule.ErrorMessage!);
        return settings;
    }

    /// <summary>Adds a problem for each of these settings that is empty.</summary>
    /// <param name="problems">Gets the sentences.</param>
    /// <param name="because">The setting that makes them necessary, such as <c>FileStorage:Type is "AmazonS3"</c>.</param>
    /// <param name="settings">Paths and values.</param>
    public static void Require(this ICollection<string> problems, string because, params (string Path, string? Value)[] settings)
    {
        foreach (var (path, _) in settings.Where(s => string.IsNullOrWhiteSpace(s.Value)))
            problems.Add($"{because}, but {path} is empty.");
    }

    // The binder stops at the first wrong value and shows it in its message, and it ignores a plain value where a list belongs.
    private static IEnumerable<string> findWrongForms(IConfigurationSection section, Type type)
    {
        foreach (var child in section.GetChildren())
        {
            var property = type.GetProperty(child.Key, BindingFlags.Public | BindingFlags.Instance | BindingFlags.IgnoreCase);
            if (property == null)
                continue;
            var form = Nullable.GetUnderlyingType(property.PropertyType) ?? property.PropertyType;
            if (form.IsArray)
            {
                if (!string.IsNullOrEmpty(child.Value))
                    yield return $"{child.Path} is a list, so its first value belongs to {child.Path}:0, "
                        + $"or {child.Path.Replace(":", "__")}__0 as an environment variable.";
                // The binder leaves out what it cannot read, so a filter with a typing error would be no filter.
                foreach (var entry in child.GetChildren().Where(e => e.Value != null && !hasForm(e.Value, form.GetElementType()!)))
                    yield return $"{entry.Path} has to be {describe(form.GetElementType()!)}.";
            }
            else if (TypeDescriptor.GetConverter(form).CanConvertFrom(typeof(string)))
            {
                var mayBeEmpty = form != property.PropertyType;
                // Since .NET 10 the binder also takes a null of the file, and a text that is null would break the checks that follow.
                if (child.Value == null && !mayBeEmpty)
                    yield return $"{child.Path} is null. Write a value, or leave the setting out.";
                else if (child.Value is { } text && !(mayBeEmpty && text.Length == 0) && !hasForm(text, form))
                    yield return $"{child.Path} has to be {describe(form)}.";
            }
            else
            {
                foreach (var problem in findWrongForms(child, form))
                    yield return problem;
            }
        }
    }

    private static bool hasForm(string text, Type form)
    {
        if (form.IsEnum)
            return Enum.GetNames(form).Contains(text, StringComparer.OrdinalIgnoreCase);
        try
        {
            TypeDescriptor.GetConverter(form).ConvertFromInvariantString(text);
            return true;
        }
        catch (Exception) // each converter has its own
        {
            return false;
        }
    }

    private static string describe(Type form) =>
        form.IsEnum ? $"one of {string.Join(", ", Enum.GetNames(form))}"
        : form == typeof(bool) ? "true or false"
        : form == typeof(int) || form == typeof(long) ? "a whole number"
        : form == typeof(TimeSpan) ? "a length of time, such as 12:00:00 or 365.00:00:00"
        : $"a {form.Name}";
}
