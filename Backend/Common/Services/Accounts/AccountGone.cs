using Microsoft.EntityFrameworkCore;

namespace LetsDate.Common.Services.Accounts;

/// <summary>For the moment in which somebody deletes the account and still has a request on its way.</summary>
public static class AccountGone
{
    /// <summary>
    /// Saves something of an account. When the database refuses it because the account is gone, the answer is that of a session that has
    /// ended.
    /// </summary>
    /// <param name="accounts">The accounts.</param>
    /// <param name="accountId">The account.</param>
    /// <param name="save">Saves it. A transaction has to begin and end in here, because after an error nothing can be read in it any more.</param>
    /// <param name="cancelToken">Stops the work.</param>
    public static async Task SaveForAsync(this IAccountQuery accounts, Guid accountId, Func<Task> save, CancellationToken cancelToken)
    {
        try
        {
            await save();
        }
        catch (DbUpdateException)
        {
            // Each engine reports a missing row in its own way, so look for it instead.
            if (await accounts.Accounts.AnyAsync(a => a.Id == accountId, cancelToken))
                throw;
            throw Errors.LoginRequired();
        }
    }
}
