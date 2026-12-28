using System.ComponentModel.DataAnnotations;

namespace LetsDate.Services.Safety.Settings;

/// <summary>The section <c>SafetySettings</c>.</summary>
public class SafetySettings
{
    public const string Section = "SafetySettings";

    /// <summary>
    /// How long a settled report is kept, with its copy of messages or texts, from 1 to 3650 days. Open reports stay. Default: 180 days.
    /// </summary>
    [Range(typeof(TimeSpan), "1.00:00:00", "3650.00:00:00",
        ErrorMessage = $"{Section}:{nameof(KeepReportsFor)} has to be from 1 to 3650 days, such as 180.00:00:00.")]
    public TimeSpan KeepReportsFor { get; set; } = TimeSpan.FromDays(180);
}
