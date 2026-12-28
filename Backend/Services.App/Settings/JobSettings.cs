using CommonLibraries.AspNetCore.HostedJobs;
using LetsDate.Common;
using Microsoft.Extensions.Configuration;

namespace LetsDate.Services.App.Settings;

public static class JobSettings
{
    private static readonly TimeSpan day = TimeSpan.FromDays(1);

    /// <summary>Finds what is wrong with the settings of a scheduled job. Each feature with a job calls it in its check of the settings.</summary>
    /// <typeparam name="T">The settings of the job.</typeparam>
    /// <param name="configuration">The settings.</param>
    /// <param name="section">The section of the job.</param>
    /// <param name="problems">Gets one sentence for each problem.</param>
    public static void CheckJob<T>(this IConfiguration configuration, string section, ICollection<string> problems)
        where T : HostedJobSettings, new()
    {
        var schedule = configuration.ReadSection<T>(section, problems).IntervalSettings;
        if (schedule?.FirstRunAt == null || schedule.Interval == null)
            return;

        // The schedule begins again at FirstRunAt every day. With 7 hours, the last run of a day would be 3 hours before the first of
        // the next one, which is then refused as too early.
        var interval = schedule.Interval.Value;
        var isPartOfDay = interval > TimeSpan.Zero && interval < day;
        if (isPartOfDay && day.Ticks % interval.Ticks != 0)
            problems.Add($"{section}:IntervalSettings:Interval has to divide a day evenly, such as 06:00:00, because FirstRunAt is set.");
    }
}
