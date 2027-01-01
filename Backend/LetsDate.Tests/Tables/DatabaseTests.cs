using LetsDate.Common.Settings;
using LetsDate.Database;
using LetsDate.Services.App.Models.Jobs;
using LetsDate.Tests.Infrastructure;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace LetsDate.Tests.Tables;

[Parallelizable(ParallelScope.All)]
public class DatabaseTests
{
    [TestCase("", "", "database.db", "")]
    [TestCase("Sqlite", "Data Source=other/x.db", "other/x.db", "")]
    [TestCase("MsSql", "Server=db.example.com;Database=d;User Id=u;Password=hidden", "db.example.com", "d")]
    [TestCase("Postgres", "Host=db.example.com;Database=d;Username=u;Password=hidden", "tcp://db.example.com:5432", "d")]
    [TestCase("MySql", "Server=db.example.com;Database=d;User ID=u;Password=hidden", "db.example.com", "d")]
    public void The_log_learns_the_server_and_the_name_of_the_database(string type, string connectionString, string server, string name)
    {
        var settings = new ConfigurationBuilder()
            .AddInMemoryCollection([new("ConnectionStrings:InternalDbType", type), new("ConnectionStrings:InternalDb", connectionString)]).Build();
        var database = new ServiceCollection().AddDatabase(settings);
        Assert.That((database.Server, database.Name), Is.EqualTo((server, name)));
    }

    [TestCase(InternalDbType.Sqlite, "Data Source=x.db")]
    [TestCase(InternalDbType.Postgres, "Host=x")]
    [TestCase(InternalDbType.MsSql, "Server=x")]
    [TestCase(InternalDbType.MySql, "Server=x")]
    public async Task Every_engine_has_a_migration_for_the_latest_tables(InternalDbType type, string connection)
    {
        await using var db = AppDbFactory.Create(new(type, connection, null));
        Assert.That(db.Database.HasPendingModelChanges(), Is.False, "see \"A changed table\" in Backend/CLAUDE.md");
    }

    [Test]
    public async Task The_rules_for_all_engines_hold_on_SQLite()
    {
        using var folder = new TempFolder();
        var database = new DatabaseConnection(InternalDbType.Sqlite, $"Data Source={folder.PathOf("test.db")}", null);
        await using (var db = AppDbFactory.Create(database))
            await db.Database.MigrateAsync();
        await DatabaseRules.CheckAsync(database);
    }
}

/// <summary>What has to hold on every engine. SQLite is tested here, the others in Live/.</summary>
public static class DatabaseRules
{
    private static readonly TimeSpan hour = TimeSpan.FromHours(1);

    public static async Task CheckAsync(DatabaseConnection database)
    {
        await a_time_comes_back_as_it_was_saved(database);
        await two_claimers_at_once_give_one_winner(database);
        await schedules_half_an_interval_apart_run_once_in_each(database);
        await a_claim_succeeds_again_after_the_interval(database);
        await a_claim_of_a_wrong_clock_does_not_block_the_job(database);
    }

    private static async Task a_time_comes_back_as_it_was_saved(DatabaseConnection database)
    {
        var time = new DateTime(2026, 12, 27, 23, 59, 58, DateTimeKind.Utc).AddTicks(1234567);
        await using (var db = AppDbFactory.Create(database))
        {
            db.JobRuns.Add(new JobRun { Job = "time", LastClaim = time });
            await db.SaveChangesAsync();
        }
        await using var again = AppDbFactory.Create(database);
        var read = (await again.JobRuns.SingleAsync(r => r.LastClaim == time)).LastClaim;
        Assert.That(read.Kind, Is.EqualTo(DateTimeKind.Utc));
        Assert.That(read, Is.EqualTo(time.AddTicks(-7)), "cut to microseconds");
    }

    private static async Task two_claimers_at_once_give_one_winner(DatabaseConnection database)
    {
        var clock = new TestClock(new(2026, 12, 27, 3, 0, 0, TimeSpan.Zero));
        var servers = Enumerable.Range(0, 2).Select(_ => TestDatabase.JobRunsOf(database, clock)).ToArray();
        // Often, because two calls do not always meet. First each time without a row, then with an old one.
        for (var round = 0; round < 25; round++)
        {
            Assert.That(await winnersAsync($"race-{round}"), Is.EqualTo(1), $"new job, round {round}");
            clock.Now += hour;
            Assert.That(await winnersAsync($"race-{round}"), Is.EqualTo(1), $"known job, round {round}");
        }

        async Task<int> winnersAsync(string job)
        {
            using var start = new Barrier(servers.Length);
            var claims = await Task.WhenAll(servers.Select(server => Task.Factory.StartNew(() =>
            {
                start.SignalAndWait();
                return server.TryClaimAsync(job, hour, CancellationToken.None);
            }, CancellationToken.None, TaskCreationOptions.LongRunning, TaskScheduler.Default).Unwrap()));
            return claims.Count(won => won);
        }
    }

    private static async Task schedules_half_an_interval_apart_run_once_in_each(DatabaseConnection database)
    {
        var clock = new TestClock(new(2026, 12, 27, 3, 0, 0, TimeSpan.Zero));
        var (first, second) = (TestDatabase.JobRunsOf(database, clock), TestDatabase.JobRunsOf(database, clock));
        var runs = new List<string>();
        for (var turn = 0; turn < 4; turn++)
        {
            await first.RunOnceAsync("half", new() { Interval = hour }, run("first"), CancellationToken.None);
            clock.Now += hour / 2;
            await second.RunOnceAsync("half", new() { Interval = hour }, run("second"), CancellationToken.None);
            clock.Now += hour / 2;
        }
        Assert.That(runs, Is.EqualTo(new[] { "first", "first", "first", "first" }));

        Func<CancellationToken, Task> run(string server) => _ =>
        {
            runs.Add(server);
            return Task.CompletedTask;
        };
    }

    private static async Task a_claim_of_a_wrong_clock_does_not_block_the_job(DatabaseConnection database)
    {
        var clock = new TestClock(new(2027, 12, 27, 3, 0, 0, TimeSpan.Zero));
        var server = TestDatabase.JobRunsOf(database, clock);
        Assert.That(await server.TryClaimAsync("clock", hour, CancellationToken.None), Is.True, "a year ahead");
        clock.Now = clock.Now.AddYears(-1);
        Assert.That(await server.TryClaimAsync("clock", hour, CancellationToken.None), Is.True, "the right time");
        clock.Now -= hour / 2;
        Assert.That(await server.TryClaimAsync("clock", hour, CancellationToken.None), Is.False, "half an interval ahead is only a slow clock here");
    }

    private static async Task a_claim_succeeds_again_after_the_interval(DatabaseConnection database)
    {
        var clock = new TestClock(new(2026, 12, 27, 3, 0, 0, TimeSpan.Zero));
        var server = TestDatabase.JobRunsOf(database, clock);
        Assert.That(await claimAfterAsync(TimeSpan.Zero), Is.True, "nobody had it");
        Assert.That(await claimAfterAsync(hour * 0.8), Is.False, "too early");
        Assert.That(await claimAfterAsync(hour * 0.2 - TimeSpan.FromSeconds(1)), Is.True, "a timer that fired a second early");
        Assert.That(await claimAfterAsync(hour), Is.True, "after the interval");

        Task<bool> claimAfterAsync(TimeSpan wait)
        {
            clock.Now += wait;
            return server.TryClaimAsync("again", hour, CancellationToken.None);
        }
    }
}
