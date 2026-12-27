using CommonLibraries.AspNetCore.HostedJobs;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;

namespace LetsDate.Services.App.Jobs;

/// <summary>A job that has a row from the start of the application on.</summary>
internal sealed record JobName(string Name);

internal sealed class JobRunService(IServiceScopeFactory scopes, TimeProvider time, IEnumerable<JobName> jobs, ILogger<JobRunService> log)
    : IJobRunService
{
    // Timers vary by milliseconds, and in spring a daily job at a fixed time comes after 23 hours. If the whole interval had to be
    // over, the job would then wait for another one.
    private const double NeededPart = 0.9;

    // What the library uses for a schedule without an interval.
    private static readonly TimeSpan defaultInterval = TimeSpan.FromDays(1);

    public async Task<bool> RunOnceAsync(string job, IntervalSettings schedule, Func<CancellationToken, Task> work, CancellationToken cancelToken)
    {
        var interval = schedule.Interval is { } own && own > TimeSpan.Zero ? own : defaultInterval;
        if (!await TryClaimAsync(job, interval, cancelToken))
        {
            log.LogInformation("{Job} ran less than {Interval} ago, so this server skips it", job, interval);
            return false;
        }
        await work(cancelToken);
        return true;
    }

    /// <summary>Inserts the rows of all jobs that have none.</summary>
    internal async Task InsertRowsAsync(CancellationToken cancelToken)
    {
        foreach (var job in jobs)
            await insertRowAsync(job.Name, cancelToken);
    }

    /// <summary>Takes the job when its last claim is old enough.</summary>
    internal async Task<bool> TryClaimAsync(string job, TimeSpan interval, CancellationToken cancelToken)
    {
        // The row is there from the start on, unless somebody emptied the tables since.
        return await claimAsync() || await insertRowAsync(job, cancelToken) && await claimAsync();

        async Task<bool> claimAsync()
        {
            var now = time.GetUtcNow().UtcDateTime;
            var lastBefore = now - interval * NeededPart;
            await using var scope = scopes.CreateAsyncScope();
            // The database looks at the condition and changes the row in one step, so two servers cannot both change it.
            return await scope.ServiceProvider.GetRequiredService<IAppDbContext>().JobRuns
                .Where(r => r.Job == job && r.LastClaim <= lastBefore)
                .ExecuteUpdateAsync(r => r.SetProperty(x => x.LastClaim, now), cancelToken) == 1;
        }
    }

    /// <returns>True when there was no row before.</returns>
    private async Task<bool> insertRowAsync(string job, CancellationToken cancelToken)
    {
        // A context of its own: after a refused insert, the row would stay in the one of the caller.
        await using var scope = scopes.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<IAppDbContext>();
        if (await existsAsync())
            return false;
        db.JobRuns.Add(new JobRun { Job = job, LastClaim = DateTime.UnixEpoch });
        try
        {
            await db.SaveChangesAsync(cancelToken);
        }
        catch (DbUpdateException)
        {
            // Another server may have been faster. Each engine reports a double key in its own way, so look for its row instead.
            if (!await existsAsync())
                throw;
        }
        return true;

        Task<bool> existsAsync() => db.JobRuns.AnyAsync(r => r.Job == job, cancelToken);
    }
}
