using CommonLibraries;
using LetsDate.Common;
using LetsDate.Common.Services.Saving;
using LetsDate.Common.Services.Transactions;
using LetsDate.Common.Settings;
using LetsDate.Database;
using LetsDate.Services.App.Models.Jobs;
using LetsDate.Services.Members.Models.Discover;
using LetsDate.Services.Members.Models.Members;
using LetsDate.Services.Members.Models.Members.DTOs;
using LetsDate.Services.Members.Services.Members;
using LetsDate.Services.Members.Services.Profile;
using LetsDate.Tests.Infrastructure;
using LetsDate.Tests.Tables;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace LetsDate.Tests;

/// <summary>
/// Two transactions that wait for each other. The database ends one of them, and nobody notices. On SQLite, only one writes at a time, so the
/// second one waits there and everything else is the same.
/// </summary>
[TestFixtureSource(typeof(TestEngines), nameof(TestEngines.All))]
public sealed class DeadlockTests(InternalDbType type)
{
    private TwoServers _servers = null!;

    [OneTimeSetUp]
    public async Task Start() => _servers = await TwoServers.StartAsync(type);

    [OneTimeTearDown]
    public async Task Stop()
    {
        if (_servers != null)
            await _servers.DisposeAsync();
    }

    [Test]
    public async Task Work_that_the_database_ends_runs_again_as_a_whole()
    {
        var (first, second) = newJobs();
        var tries = 0;
        var told = 0;

        await _servers.UseAsync(async services =>
        {
            var transactions = services.GetRequiredService<ITransactionService>();
            var db = services.GetRequiredService<AppDb>();

            await runInDeadlockAsync(first, second, () => transactions.RunAsync(async () =>
            {
                tries++;
                transactions.AfterCommit(() => Task.FromResult(told++));

                await addAsync(db, first);
                await addAsync(db, second);
            }, CancellationToken.None));
        });

        Assert.That(tries, Is.EqualTo(type == InternalDbType.Sqlite ? 1 : 2));
        Assert.That(told, Is.EqualTo(1), "nobody hears of the try that failed");
        Assert.That(await countAsync(first, second), Is.EqualTo(2));
    }

    [Test]
    public async Task A_save_that_the_database_ends_is_done_again()
    {
        var (first, second) = newJobs();
        await using var db = _servers.Open();
        db.JobRuns.AddRange(newJob(first), newJob(second));

        await runInDeadlockAsync(first, second, () => db.SaveDespiteDeadlocksAsync(CancellationToken.None));

        Assert.That(await countAsync(first, second), Is.EqualTo(2));
    }

    [TestCase(true)]
    [TestCase(false)]
    public async Task A_like_that_the_database_ends_is_stored_all_the_same(bool isOtherTabStored)
    {
        var ada = await _servers.AddAsync();
        var ben = await _servers.AddAsync();
        Assert.That(await ada.SendAsync("POST", "/api/discover/passes", new { MemberId = ben.Id }), Is.EqualTo("204"));

        // The other tab has the like, and wants the pass. The request has deleted the pass, and wants the like.
        await using var otherTab = _servers.Open();
        await using var transaction = await TestEngineDatabase.BeginWinnerAsync(otherTab);
        otherTab.MemberLikes.Add(new() { SourceId = ada.Id, TargetId = ben.Id, CreatedAt = TestRows.Now });
        await otherTab.SaveChangesAsync();
        var liking = Task.Run(() => ada.SendAsync("POST", "/api/likes", new { MemberId = ben.Id }));
        await waitForItAsync(liking);

        await otherTab.MemberPasses.Where(p => p.MemberId == ada.Id).ExecuteUpdateAsync(p => p.SetProperty(x => x.CreatedAt, TestRows.Now));
        if (isOtherTabStored)
            await transaction.CommitAsync();
        else
            await transaction.RollbackAsync();

        Assert.That(await liking, Is.EqualTo("200"));
        await using var db = _servers.Open();
        Assert.That(await db.MemberLikes.CountAsync(l => l.SourceId == ada.Id), Is.EqualTo(1));
        Assert.That(await db.MemberPasses.AnyAsync(p => p.MemberId == ada.Id), Is.False);
    }

    // Both wait for a row that is taken back. Then MySQL lets both go on, they wait for each other, and it ends one of them.

    [Test]
    public async Task Two_servers_that_wait_for_the_same_job_do_it_once()
    {
        var job = newJobs().First;

        var isClaimed = await runBehindAsync(newJob(job), _ =>
            TestDatabase.JobRunsOf(_servers.Connection, _servers.Clock).TryClaimAsync(job, TimeSpan.FromHours(1), CancellationToken.None));

        Assert.That(isClaimed, Is.EquivalentTo(new[] { true, false }));
    }

    [Test]
    public async Task Two_tabs_that_wait_for_the_same_pass_store_it_once()
    {
        var ada = await _servers.AddAsync();
        var ben = await _servers.AddAsync();
        var pass = new MemberPass { MemberId = ada.Id, TargetId = ben.Id, CreatedAt = TestRows.Now };

        var answers = await runBehindAsync(pass, server =>
            _servers.BrowserAt(server, ada.Id).SendAsync("POST", "/api/discover/passes", new { MemberId = ben.Id }));

        Assert.That(answers, Is.All.EqualTo("204"));
    }

    [Test]
    public async Task Two_who_wait_for_the_same_interest_do_not_add_it_twice()
    {
        var name = $"{Guid.NewGuid():N}";

        var results = await runBehindAsync(TestRows.Interest(name), async server =>
        {
            try
            {
                await _servers.UseAsync(services => services.GetRequiredService<IProfileCatalogService>()
                    .CreateInterestAsync(new() { Name = name, Enabled = true }, CancellationToken.None), server);
                return "added";
            }
            catch (AppException<ErrorCode> ex)
            {
                return $"{ex.Error}";
            }
        });

        Assert.That(results, Is.EquivalentTo(new[] { "added", "InvalidInput" }));
    }

    [Test]
    public async Task Two_registrations_that_wait_for_the_same_profile_make_it_once()
    {
        var ada = await _servers.AddWithoutProfileAsync();
        var input = new CreateMemberDTO { KnownAs = "Ada", City = "Győr", BirthDate = new(1996, 2, 29), Gender = Gender.Female, Country = Country.HU };

        await runBehindAsync(TestRows.Member(ada.Id), async server =>
        {
            await _servers.UseAsync(services => services.GetRequiredService<IMemberService>().CreateAsync(ada.Id, input, CancellationToken.None), server);
            return true;
        });

        Assert.That((await _servers.ReadAsync(ada.Id)).KnownAs, Is.EqualTo("Ada"));
    }

    /// <summary>Runs work that adds two jobs, while another transaction has the second one and then wants the first one too.</summary>
    private async Task runInDeadlockAsync(string first, string second, Func<Task> work)
    {
        await using var other = _servers.Open();
        await using var transaction = await TestEngineDatabase.BeginWinnerAsync(other);
        await addAsync(other, second);
        var working = Task.Run(work);
        await waitForItAsync(working);

        await addAsync(other, first);
        await transaction.RollbackAsync();
        await working;
    }

    /// <summary>Runs the same work on both servers, while another transaction has the row that both want. That one then takes it back.</summary>
    private async Task<T[]> runBehindAsync<T>(object row, Func<int, Task<T>> work)
    {
        await using var other = _servers.Open();
        await using var transaction = await other.Database.BeginTransactionAsync();
        other.Add(row);
        await other.SaveChangesAsync();
        var one = Task.Run(() => work(0));
        var two = Task.Run(() => work(1));
        await waitForItAsync(one);

        await transaction.RollbackAsync();
        return await Task.WhenAll(one, two);
    }

    /// <summary>PostgreSQL ends the one that has waited for a second. The work has to be that one, so it gets a head start, but less than a second.</summary>
    private static async Task waitForItAsync(Task work)
    {
        await Task.Delay(TimeSpan.FromMilliseconds(500));
        Assert.That(work.IsCompleted, Is.False, "it did not wait for the other transaction");
    }

    private static (string First, string Second) newJobs() => ($"a {Guid.NewGuid()}", $"b {Guid.NewGuid()}");

    private static JobRun newJob(string name) => new() { Job = name, LastClaim = TestRows.Now };

    private static async Task addAsync(AppDb db, string job)
    {
        db.JobRuns.Add(newJob(job));
        await db.SaveChangesAsync();
    }

    private async Task<int> countAsync(params string[] jobs)
    {
        await using var db = _servers.Open();
        return await db.JobRuns.CountAsync(r => jobs.Contains(r.Job));
    }
}
