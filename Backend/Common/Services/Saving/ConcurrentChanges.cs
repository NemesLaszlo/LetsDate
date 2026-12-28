using System.Data.Common;
using System.Globalization;
using CommonLibraries;

namespace LetsDate.Common.Services.Saving;

/// <summary>
/// For two transactions that wait for each other. The database then ends one of them, a deadlock, and that one can do all of its work again.
/// </summary>
public static class ConcurrentChanges
{
    /// <summary>How often a change is tried before the application gives up.</summary>
    public const int MostTries = 5;

    /// <summary>
    /// True when the database ended the transaction as a deadlock. Never on SQLite, where only one writes at a time.
    /// EF Core can put this error into an <see cref="InvalidOperationException"/>, so a catch block for database errors alone misses it.
    /// </summary>
    public static bool IsDeadlock(this Exception exception)
    {
        var error = exception.GetInnerException<DbException>();
        if (error == null)
            return false;

        // By name, because this project does not know the providers of the databases.
        return error.GetType().Name switch
        {
            "SqlException" => numberOf(error) == 1205,
            "MySqlException" => numberOf(error) == 1213,
            "PostgresException" => error.SqlState == "40P01",
            _ => false
        };
    }

    /// <summary>
    /// Saves the changes of the context, and tries again when the database ended them as a deadlock. Inside a transaction there is only one
    /// try, because the deadlock ends the whole transaction. <c>ITransactionService</c> then repeats all of its work.
    /// </summary>
    public static async Task SaveDespiteDeadlocksAsync(this IDbContext db, CancellationToken cancelToken)
    {
        var canRepeat = db.Database.CurrentTransaction == null;

        for (var tries = 1; ; tries++)
        {
            try
            {
                await db.SaveChangesAsync(cancelToken);
                return;
            }
            catch (Exception ex) when (canRepeat && tries < MostTries && ex.IsDeadlock())
            {
                // Nothing was saved, and the context still has the changes.
            }
        }
    }

    private static int numberOf(DbException error)
    {
        var number = error.GetType().GetProperty("Number")?.GetValue(error);
        return Convert.ToInt32(number, CultureInfo.InvariantCulture);
    }
}
