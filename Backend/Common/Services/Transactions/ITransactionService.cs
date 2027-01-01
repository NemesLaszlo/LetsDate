namespace LetsDate.Common.Services.Transactions;

/// <summary>
/// One transaction for several services. A service that is called by another one inside its transaction joins it, so either everything they do
/// is stored or nothing.
/// </summary>
public interface ITransactionService
{
    /// <summary>
    /// Runs the work and commits. Inside the work of a caller it only runs the work, and the commit is that of the caller. An exception undoes
    /// everything.
    /// When the database ends the transaction as a deadlock, the whole work runs again. So the work itself loads and creates what it changes,
    /// and what cannot be undone goes into <see cref="AfterCommit"/>.
    /// </summary>
    /// <param name="work">Reads and changes the database.</param>
    /// <param name="cancelToken">Stops the work.</param>
    Task RunAsync(Func<Task> work, CancellationToken cancelToken);

    /// <summary>
    /// Does something as soon as the outermost work is committed, and never when it fails: messages to browsers, and files that go away.
    /// Neither can be taken back. When it fails itself, the log has a warning, and the caller hears nothing: the change is stored.
    /// </summary>
    /// <param name="action">It gets no token of the request, because it has to run even when the browser has left meanwhile.</param>
    /// <exception cref="InvalidOperationException">There is no work of <see cref="RunAsync"/> around this call.</exception>
    void AfterCommit(Func<Task> action);
}
