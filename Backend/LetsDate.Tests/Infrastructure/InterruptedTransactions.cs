using LetsDate.Common.Services.Transactions;

namespace LetsDate.Tests.Infrastructure;

/// <summary>The real transactions, with something in between that a test chooses.</summary>
internal sealed class InterruptedTransactions(ITransactionService transactions, Interruption interruption) : ITransactionService
{
    public async Task RunAsync(Func<Task> work, CancellationToken cancelToken)
    {
        if (interruption.Before != null)
            await interruption.Before();

        await transactions.RunAsync(work, cancelToken);

        if (interruption.After != null)
            await interruption.After();
    }

    public void AfterCommit(Func<Task> action) => transactions.AfterCommit(action);
}
