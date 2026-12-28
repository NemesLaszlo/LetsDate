using LetsDate.Services.App.Services.Health;
using LetsDate.Tests.Infrastructure;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Diagnostics.HealthChecks;

namespace LetsDate.Tests.Start;

public class ReadinessTests
{
    [Test]
    public async Task Many_questions_run_the_checks_once()
    {
        var asked = 0;
        await using var services = new ServiceCollection().AddLogging().AddHealthChecks()
            .AddAsyncCheck("slow", async () =>
            {
                Interlocked.Increment(ref asked);
                await Task.Delay(50);
                return HealthCheckResult.Healthy();
            }, ["ready"]).Services.BuildServiceProvider();
        var clock = new TestClock(DateTimeOffset.UnixEpoch);
        var readiness = new Readiness(services.GetRequiredService<HealthCheckService>(), clock);

        await Task.WhenAll(Enumerable.Range(0, 20).Select(_ => readiness.CheckAsync()));
        await readiness.CheckAsync();
        Assert.That(asked, Is.EqualTo(1));

        clock.Now += Readiness.KeepFor;
        await readiness.CheckAsync();
        Assert.That(asked, Is.EqualTo(2));
    }
}
