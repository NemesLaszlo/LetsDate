using CommonLibraries.AspNetCore.HostedJobs;
using LetsDate.Common.Services.Saving;
using LetsDate.Services.App.Models.Jobs;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;

namespace LetsDate.Services.App.Services.Jobs;

internal sealed class JobRunService(IServiceScopeFactory scopes, TimeProvider time, ILogger<JobRunService> log) : IJobRunService
{
    // Timers vary by milliseconds, and in spring a daily job at a fixed time comes after 23 hours. If the whole interval had to be
    // over, the job would then wait for another one.
    private const double NeededPart = 0.9;

    // Until CommonLibraries is fixed: a copy of what it uses for a schedule without an interval, because it does not tell.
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

    /// <summary>Takes the job when its last claim is old enough, or when there was none.</summary>
    internal async Task<bool> TryClaimAsync(string job, TimeSpan interval, CancellationToken cancelToken)
    {
        var now = time.GetUtcNow().UtcDateTime;
        var (lastBefore, latest) = (now - interval * NeededPart, now + interval);
        await using var scope = scopes.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<IJobRunDbContext>();
        // The database looks at the condition and changes the row in one step, so two servers cannot both change it.
        // A claim from the future is from a server whose clock was wrong, and would stop the job until that time.
        var changed = await db.JobRuns.Where(r => r.Job == job && (r.LastClaim <= lastBefore || r.LastClaim > latest))
            .ExecuteUpdateAsync(r => r.SetProperty(x => x.LastClaim, now), cancelToken);
        if (changed == 1)
            return true;
        if (await existsAsync())
            return false;
        db.JobRuns.Add(new JobRun { Job = job, LastClaim = now });
        try
        {
            await db.SaveDespiteDeadlocksAsync(cancelToken);
            return true;
        }
        catch (DbUpdateException)
        {
            // Another server was faster? Each engine reports a double key in its own way, so look for its row instead.
            if (!await existsAsync())
                throw;
            return false;
        }

        Task<bool> existsAsync() => db.JobRuns.AnyAsync(r => r.Job == job, cancelToken);
    }
}
