using LetsDate.Database;
using LetsDate.Services.App;
using LetsDate.Services.App.Jobs;
using LetsDate.Tests.Infrastructure;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace LetsDate.Tests;

[Parallelizable(ParallelScope.All)]
[FixtureLifeCycle(LifeCycle.InstancePerTestCase)]
public sealed class JobRunTests : IDisposable
{
    private readonly TempFolder _folder = new();
    private readonly TestClock _clock = new(new(2026, 3, 28, 2, 0, 0, TimeSpan.Zero));

    private DatabaseConnection Database => new(DbType.Sqlite, $"Data Source={_folder.PathOf("test.db")}", null);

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

    [Test]
    public async Task The_application_inserts_the_rows_of_its_jobs_and_keeps_them()
    {
        // The second start must not make the job due again.
        for (var start = 0; start < 2; start++)
        {
            await using var app = new TestApp(_folder.Path) { AddServices = services => services.AddJobRun("cleanup") };
            app.CreateClient();
            await using var scope = app.Services.CreateAsyncScope();
            var row = await scope.ServiceProvider.GetRequiredService<IAppDbContext>().JobRuns.SingleAsync(r => r.Job == "cleanup");
            Assert.That(row.LastClaim == DateTime.UnixEpoch, Is.EqualTo(start == 0));
            Assert.That(await app.Services.GetRequiredService<IJobRunService>()
                .RunOnceAsync("cleanup", new(), _ => Task.CompletedTask, CancellationToken.None), Is.EqualTo(start == 0));
        }
    }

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
        Assert.That(() => TestDatabase.JobRunsOf(new(DbType.Sqlite, $"Data Source={_folder.PathOf("empty.db")}", null), _clock)
            .TryClaimAsync("job", TimeSpan.FromHours(1), CancellationToken.None), Throws.Exception);
}
