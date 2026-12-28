using System.Data;
using LetsDate.Common.Services.Transactions;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace LetsDate.Database.Services;

internal sealed class TransactionService(AppDb db, ILogger<TransactionService> log) : ITransactionService
{
    private readonly List<Func<Task>> _afterCommit = [];

    public async Task RunAsync(Func<Task> work, CancellationToken cancelToken)
    {
        if (db.Database.CurrentTransaction != null)
        {
            await work();
            return;
        }
        _afterCommit.Clear(); // left over from work that failed
        // MySQL would otherwise go on seeing the rows as they were at the first read, also after it waited for another server.
        await using (var transaction = await db.Database.BeginTransactionAsync(IsolationLevel.ReadCommitted, cancelToken))
        {
            await work();
            await transaction.CommitAsync(cancelToken);
        }
        foreach (var action in _afterCommit)
            await tryAsync(action);
    }

    public void AfterCommit(Func<Task> action)
    {
        if (db.Database.CurrentTransaction == null)
            throw new InvalidOperationException("There is no transaction that could be committed. Call this inside the work of RunAsync.");
        _afterCommit.Add(action);
    }

    private async Task tryAsync(Func<Task> action)
    {
        try
        {
            await action();
        }
        catch (Exception ex)
        {
            log.LogWarning(ex, "A change is stored, but what follows it failed. A browser may show the old state until it asks again, or a file "
                + "stays until the next clean-up. If this comes often, look at the cache and the file store");
        }
    }
}
