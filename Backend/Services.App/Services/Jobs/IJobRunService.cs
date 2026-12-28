using CommonLibraries.AspNetCore.HostedJobs;

namespace LetsDate.Services.App.Services.Jobs;

/// <summary>Lets one server do the work of a scheduled job that all of them have.</summary>
public interface IJobRunService
{
    /// <summary>
    /// Does the work, unless a server took the job less than nine tenths of an interval ago. Call it in <c>Run</c> of an
    /// <see cref="IHostedJob{T}"/>. The first call ever takes the job.
    /// When the work fails or its server dies, nobody takes it over: the next run has to find what is left.
    /// </summary>
    /// <param name="job">The name of the job, at most 100 characters.</param>
    /// <param name="schedule">The schedule of the job. Its interval must be the same on every server.</param>
    /// <param name="work">The work.</param>
    /// <param name="cancelToken">Stops the work.</param>
    /// <returns>True when this server did the work.</returns>
    Task<bool> RunOnceAsync(string job, IntervalSettings schedule, Func<CancellationToken, Task> work, CancellationToken cancelToken);
}
