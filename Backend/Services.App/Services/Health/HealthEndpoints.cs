using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Routing;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Diagnostics.HealthChecks;
using Microsoft.Extensions.Hosting;

namespace LetsDate.Services.App.Services.Health;

public static class HealthEndpoints
{
    private static readonly string[] methods = [HttpMethods.Get, HttpMethods.Head];

    /// <summary>
    /// <c>/health/live</c>: the process answers, so it must not be restarted. <c>/health/ready</c>: the database answers too, so it may
    /// get requests. A cache or file store that is away is only named there. The reason of a failure is in the log only.
    /// </summary>
    public static void MapHealthEndpoints(this IEndpointRouteBuilder endpoints)
    {
        endpoints.MapMethods("/health/live", methods, context => writeAsync(context, HealthStatus.Healthy, [])).AllowAnonymous();
        endpoints.MapMethods("/health/ready", methods, async context =>
        {
            if (context.RequestServices.GetRequiredService<IHostApplicationLifetime>().ApplicationStopping.IsCancellationRequested)
            {
                await writeAsync(context, HealthStatus.Unhealthy, []);
                return;
            }
            var report = await context.RequestServices.GetRequiredService<Readiness>().CheckAsync().WaitAsync(context.RequestAborted);
            await writeAsync(context, report.Status, report.Entries.ToDictionary(e => e.Key, e => e.Value.Status.ToString()));
        }).AllowAnonymous();
    }

    private static Task writeAsync(HttpContext context, HealthStatus status, Dictionary<string, string> checks)
    {
        context.Response.StatusCode = status == HealthStatus.Unhealthy ? StatusCodes.Status503ServiceUnavailable : StatusCodes.Status200OK;
        context.Response.Headers.CacheControl = "no-store";
        return context.Response.WriteAsJsonAsync(new { Status = status.ToString(), Checks = checks });
    }
}
