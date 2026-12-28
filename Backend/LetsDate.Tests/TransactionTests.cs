using System.Collections.Concurrent;
using CommonLibraries;
using LetsDate.Common;
using LetsDate.Common.Services.Accounts;
using LetsDate.Common.Services.Transactions;
using LetsDate.Common.Settings;
using LetsDate.Database;
using LetsDate.Tests.Infrastructure;
using LetsDate.Tests.Tables;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;

namespace LetsDate.Tests;

/// <summary>What several services store together, and what happens after it.</summary>
[TestFixtureSource(typeof(TestEngines), nameof(TestEngines.All))]
public sealed class TransactionTests(InternalDbType type)
{
    private readonly ConcurrentQueue<string> _log = [];
    private TestEngineDatabase _database = null!;
    private TestApp _app = null!;

    [OneTimeSetUp]
    public async Task Start()
    {
        _database = new TestEngineDatabase(type);
        _app = new TestApp(_database.Settings)
        {
            AddServices = services =>
            {
                TestAccounts.Add(services);
                services.AddSingleton<ILoggerFactory>(new ListLoggerFactory(_log));
            }
        };
        await _app.CreateAccountsAsync();
    }

    [OneTimeTearDown]
    public async Task Stop()
    {
        if (_app != null)
            await _app.DisposeAsync();
        if (_database != null)
            await _database.DisposeAsync();
    }

    [Test]
    public async Task What_a_service_does_inside_another_one_is_stored_with_it_and_told_after_it()
    {
        await using var scope = _app.Services.CreateAsyncScope();
        var (transactions, db) = servicesOf(scope);
        var (outer, inner) = (TestRows.Question(), TestRows.Question());
        var told = new List<string>();
        await transactions.RunAsync(async () =>
        {
            db.Add(outer);
            await db.SaveChangesAsync();
            await transactions.RunAsync(async () =>
            {
                db.Add(inner);
                await db.SaveChangesAsync();
                transactions.AfterCommit(async () => told.Add($"inner sees {await countAsync(outer.Id, inner.Id)}"));
            }, CancellationToken.None);
            Assert.That(told, Is.Empty, "the outer work can still fail");
            transactions.AfterCommit(() =>
            {
                told.Add("outer");
                return Task.CompletedTask;
            });
        }, CancellationToken.None);
        Assert.That(told, Is.EqualTo(new[] { "inner sees 2", "outer" }));
    }

    [Test]
    public async Task When_the_work_fails_nothing_is_stored_and_nobody_is_told()
    {
        await using var scope = _app.Services.CreateAsyncScope();
        var (transactions, db) = servicesOf(scope);
        var question = TestRows.Question();
        var told = 0;
        Assert.That(() => transactions.RunAsync(async () =>
        {
            db.Add(question);
            await db.SaveChangesAsync();
            transactions.AfterCommit(() => Task.FromResult(told++));
            await transactions.RunAsync(() => throw Errors.AlreadySettled(), CancellationToken.None);
        }, CancellationToken.None), Throws.TypeOf<AppException<ErrorCode>>());
        Assert.That(await countAsync(question.Id), Is.Zero);
        await transactions.RunAsync(() => Task.CompletedTask, CancellationToken.None);
        Assert.That(told, Is.Zero, "also not by the next work of the same request");
    }

    [Test]
    public async Task What_fails_after_the_commit_is_only_logged()
    {
        await using var scope = _app.Services.CreateAsyncScope();
        var (transactions, _) = servicesOf(scope);
        var told = 0;
        await transactions.RunAsync(() =>
        {
            transactions.AfterCommit(() => throw new IOException("Nobody listens."));
            transactions.AfterCommit(() => Task.FromResult(told++));
            return Task.CompletedTask;
        }, CancellationToken.None);
        Assert.That(told, Is.EqualTo(1));
        Assert.That(_log, Has.Some.Contains("A change is stored, but what follows it failed."));
        Assert.That(() => transactions.AfterCommit(() => Task.CompletedTask), Throws.InvalidOperationException, "nothing would ever run it");
    }

    [Test]
    public async Task Who_deletes_the_account_meanwhile_is_signed_out()
    {
        await using var scope = _app.Services.CreateAsyncScope();
        var (_, db) = servicesOf(scope);
        var accounts = scope.ServiceProvider.GetRequiredService<IAccountQuery>();
        var gone = Guid.NewGuid();
        db.Add(TestRows.Member(gone));
        var refused = await Assert.ThrowsAsync<AppException<ErrorCode>>(() => accounts.SaveForAsync(gone, () => db.SaveChangesAsync(), CancellationToken.None));
        Assert.That(refused!.Error, Is.EqualTo(ErrorCode.LoginRequired));

        // Somebody who is there gets the real error.
        var ada = await _app.AddPersonAsync("ada");
        db.ChangeTracker.Clear();
        db.Add(TestRows.Member(ada));
        Assert.That(() => accounts.SaveForAsync(ada, () => db.SaveChangesAsync(), CancellationToken.None), Throws.InstanceOf<DbUpdateException>());
    }

    private static (ITransactionService, AppDb) servicesOf(AsyncServiceScope scope) =>
        (scope.ServiceProvider.GetRequiredService<ITransactionService>(), scope.ServiceProvider.GetRequiredService<AppDb>());

    // On a connection of its own, which sees only what is committed.
    private async Task<int> countAsync(params Guid[] questions)
    {
        await using var db = _database.Open();
        return await db.Questions.CountAsync(q => questions.Contains(q.Id));
    }
}
