using Microsoft.Extensions.Diagnostics.HealthChecks;

namespace LetsDate.Services.App.Services.Health;

/// <summary>
/// Runs the checks at most once in a few seconds. Everybody may ask for the state, so it must not be a way to keep the database and
/// a paid file store busy.
/// </summary>
internal sealed class Readiness(HealthCheckService checks, TimeProvider time)
{
    internal static readonly TimeSpan KeepFor = TimeSpan.FromSeconds(5);

    private readonly Lock _gate = new();
    private Task<HealthReport>? _last;
    private long _startedAt;

    public Task<HealthReport> CheckAsync()
    {
        lock (_gate)
        {
            if (_last != null && (isRunning(_last) || isStillGood(_last)))
                return _last;

            _startedAt = time.GetTimestamp();
            // Not the token of the request: others wait for the same result.
            _last = Task.Run(() => checks.CheckHealthAsync(check => check.Tags.Contains(ReadyCheck.Tag)));
            return _last;
        }
    }

    private static bool isRunning(Task last) => !last.IsCompleted;

    private bool isStillGood(Task last) => last.IsCompletedSuccessfully && time.GetElapsedTime(_startedAt) < KeepFor;
}
