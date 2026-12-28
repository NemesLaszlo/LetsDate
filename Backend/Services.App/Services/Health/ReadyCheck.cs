using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Diagnostics.HealthChecks;

namespace LetsDate.Services.App.Services.Health;

/// <summary>Registers what <c>/health/ready</c> asks.</summary>
public static class ReadyCheck
{
    internal const string Tag = "ready";

    private static readonly TimeSpan timeout = TimeSpan.FromSeconds(5);

    // Below the second that Kubernetes waits for an answer by default: a cache that hangs must not make the whole answer late.
    private static readonly TimeSpan shortTimeout = TimeSpan.FromMilliseconds(800);

    /// <summary>Adds something without which the server can do nothing. While it is away, the server gets no requests.</summary>
    public static IHealthChecksBuilder AddReadyCheck<T>(this IHealthChecksBuilder checks, string name) where T : class, IHealthCheck =>
        checks.AddCheck<T>(name, HealthStatus.Unhealthy, [Tag], timeout);

    /// <summary>
    /// Adds something that is reported as degraded while it is away. The server keeps its requests: all servers share it, so they would
    /// all go at once.
    /// </summary>
    public static IHealthChecksBuilder AddOptionalReadyCheck<T>(this IHealthChecksBuilder checks, string name) where T : class, IHealthCheck =>
        checks.AddCheck<T>(name, HealthStatus.Degraded, [Tag], shortTimeout);
}
