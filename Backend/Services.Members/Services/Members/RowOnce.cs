using CommonLibraries;
using LetsDate.Common.Services.Saving;
using Microsoft.EntityFrameworkCore;

namespace LetsDate.Services.Members.Services.Members;

/// <summary>For what one member can say about another one only once, such as a like. The key of the table decides who was first.</summary>
internal static class RowOnce
{
    /// <summary>
    /// Adds the row unless it is there, also when the same request comes twice at the same moment. A transaction of the caller can go on after
    /// that.
    /// </summary>
    /// <param name="db">The context.</param>
    /// <param name="rows">The table.</param>
    /// <param name="row">The new row.</param>
    /// <param name="sameRow">Finds the row that has the same key.</param>
    /// <param name="otherId">The other member. The account can be deleted at that moment.</param>
    /// <param name="cancelToken">Stops the work.</param>
    /// <returns>Whether this call added it.</returns>
    /// <exception cref="AppException"><c>NotFound</c>: the other member is gone.</exception>
    public static async Task<bool> AddOnceAsync<T>(this IMembersDbContext db, DbSet<T> rows, T row, IQueryable<T> sameRow,
        Guid otherId, CancellationToken cancelToken) where T : class
    {
        if (await sameRow.AnyAsync(cancelToken))
            return false;

        var entry = rows.Add(row);
        try
        {
            await db.SaveDespiteDeadlocksAsync(cancelToken);
            return true;
        }
        catch (DbUpdateException ex) when (!ex.IsDeadlock())
        {
            // The context has to forget the row, or the next save would try it once more.
            entry.State = EntityState.Detached;

            // Each database reports the reason in its own way, so the code looks for it.
            if (await sameRow.AnyAsync(cancelToken))
                return false;

            if (!await db.Members.AnyAsync(m => m.Id == otherId, cancelToken))
                throw MemberVisibilityExtensions.NoSuchMember();

            throw;
        }
    }
}
