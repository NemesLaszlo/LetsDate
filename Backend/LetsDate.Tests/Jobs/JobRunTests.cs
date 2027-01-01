using CommonLibraries.AspNetCore.HostedJobs;
using LetsDate.Common.Settings;
using LetsDate.Database;
using LetsDate.Services.App.Settings;
using LetsDate.Tests.Infrastructure;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;

namespace LetsDate.Tests.Jobs;

[Parallelizable(ParallelScope.All)]
[FixtureLifeCycle(LifeCycle.InstancePerTestCase)]
public sealed class JobRunTests : IDisposable
{
    private readonly TempFolder _folder = new();
    private readonly TestClock _clock = new(new(2026, 3, 28, 2, 0, 0, TimeSpan.Zero));

    private DatabaseConnection Database => new(InternalDbType.Sqlite, $"Data Source={_folder.PathOf("test.db")}", null);

    [SetUp]
    public async Task Migrate()
    {
        await using var db = AppDbFactory.Create(Database);
        await db.Database.MigrateAsync();
    }

    public void Dispose() => _folder.Dispose();

    [Test]
    public async Task A_daily_job_runs_on_the_day_that_has_23_hours()
    {
        var server = TestDatabase.JobRunsOf(Database, _clock);
        Assert.That(await server.RunOnceAsync("daily", new(), _ => Task.CompletedTask, CancellationToken.None), Is.True);
        _clock.Now += TimeSpan.FromHours(23);
        Assert.That(await server.RunOnceAsync("daily", new(), _ => Task.CompletedTask, CancellationToken.None), Is.True);
        _clock.Now += TimeSpan.FromHours(12);
        Assert.That(await server.RunOnceAsync("daily", new(), _ => Task.CompletedTask, CancellationToken.None), Is.False);
    }

    [Test]
    public async Task A_daily_job_runs_although_its_timer_is_a_few_milliseconds_early()
    {
        var server = TestDatabase.JobRunsOf(Database, _clock);
        for (var day = 0; day < 5; day++)
        {
            Assert.That(await server.TryClaimAsync("daily", TimeSpan.FromDays(1), CancellationToken.None), Is.True, $"day {day}");
            _clock.Now += TimeSpan.FromDays(1) - TimeSpan.FromMilliseconds(7);
        }
    }

    [TestCase("03:00:00", "07:00:00", false)]
    [TestCase("03:00:00", "06:00:00", true)]
    [TestCase("03:00:00", "7.00:00:00", true)]
    [TestCase("03:00:00", null, true)]
    [TestCase(null, "07:00:00", true)]
    public void A_schedule_that_does_not_fill_the_day_evenly_is_refused(string? firstRunAt, string? interval, bool isFine)
    {
        var problems = find(("FirstRunAt", firstRunAt), ("Interval", interval));
        Assert.That(problems, Is.EqualTo(isFine ? [] : new[]
        {
            "Cleanup:IntervalSettings:Interval has to divide a day evenly, such as 06:00:00, because FirstRunAt is set."
        }));
    }

    [Test]
    public void A_filter_with_a_typing_error_is_refused() =>
        Assert.That(find(("DayFilter:0", "Monday"), ("DayFilter:1", "Tusday")), Is.EqualTo(new[]
        {
            "Cleanup:IntervalSettings:DayFilter:1 has to be one of Sunday, Monday, Tuesday, Wednesday, Thursday, Friday, Saturday."
        }));

    [Test]
    public async Task Work_that_fails_waits_for_the_next_interval()
    {
        var server = TestDatabase.JobRunsOf(Database, _clock);
        Assert.That(() => server.RunOnceAsync("failing", new(), _ => throw new IOException("no"), CancellationToken.None), Throws.TypeOf<IOException>());
        Assert.That(await server.RunOnceAsync("failing", new(), _ => Task.CompletedTask, CancellationToken.None), Is.False);
    }

    [Test]
    public async Task Jobs_do_not_wait_for_each_other()
    {
        var server = TestDatabase.JobRunsOf(Database, _clock);
        Assert.That(await server.RunOnceAsync("one", new(), _ => Task.CompletedTask, CancellationToken.None), Is.True);
        Assert.That(await server.RunOnceAsync("two", new(), _ => Task.CompletedTask, CancellationToken.None), Is.True);
    }

    [Test]
    public void An_error_of_the_database_is_not_taken_for_a_lost_claim() =>
        Assert.That(() => TestDatabase.JobRunsOf(new(InternalDbType.Sqlite, $"Data Source={_folder.PathOf("empty.db")}", null), _clock)
            .TryClaimAsync("job", TimeSpan.FromHours(1), CancellationToken.None), Throws.Exception);

    private static List<string> find(params (string Name, string? Value)[] schedule)
    {
        var problems = new List<string>();
        new ConfigurationBuilder().AddInMemoryCollection(schedule.ToDictionary(s => $"Cleanup:IntervalSettings:{s.Name}", s => s.Value)).Build()
            .CheckJob<CleanupSettings>("Cleanup", problems);
        return problems;
    }

    private sealed class CleanupSettings : HostedJobSettings;
}
