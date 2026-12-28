using LetsDate.Common;
using LetsDate.Services.Members.Models.Members;
using Microsoft.EntityFrameworkCore;

namespace LetsDate.Services.Members.Services.Members;

/// <summary>Takes the row of a member, which is the lock of the profile, see <see cref="Member"/>.</summary>
internal static class MemberRow
{
    /// <summary>
    /// Raises the revision, which holds the row until the transaction ends, and reads it after that. Call it as the first statement of a
    /// transaction. Change the row with <c>ExecuteUpdateAsync</c>: the entity is not tracked, because a caller can have read it earlier, and
    /// Entity Framework would then return the old values.
    /// </summary>
    /// <returns>Null when there is no such member.</returns>
    public static async Task<Member?> TakeAsync(this IMembersDbContext db, Guid memberId, CancellationToken cancelToken) =>
        await db.Members.Where(m => m.Id == memberId).ExecuteUpdateAsync(m => m.SetProperty(x => x.Revision, x => x.Revision + 1), cancelToken) == 0
            ? null
            : await db.Members.AsNoTracking().SingleAsync(m => m.Id == memberId, cancelToken);

    /// <summary>Takes one's own row for a change. The filter has let the request in, but a moderator can have been faster.</summary>
    /// <param name="db">The tables.</param>
    /// <param name="memberId">Who is signed in.</param>
    /// <param name="cancelToken">Stops the work.</param>
    /// <exception cref="CommonLibraries.AppException">
    /// <c>MemberSuspended</c>, or <c>LoginRequired</c> when the account was deleted a moment ago.
    /// </exception>
    public static async Task<Member> TakeOwnAsync(this IMembersDbContext db, Guid memberId, CancellationToken cancelToken)
    {
        var member = await db.TakeAsync(memberId, cancelToken) ?? throw Errors.LoginRequired();
        return member.State == MemberState.Active ? member : throw Errors.MemberSuspended();
    }

    /// <summary>
    /// The same for a change of texts. A page that was loaded before a moderator cleared the texts still shows them, and saving it would bring
    /// them back.
    /// </summary>
    /// <param name="db">The tables.</param>
    /// <param name="memberId">Who is signed in.</param>
    /// <param name="revision">The revision of the profile that the page has.</param>
    /// <param name="cancelToken">Stops the work.</param>
    /// <exception cref="CommonLibraries.AppException"><c>ProfileChanged</c>, or one of the errors above.</exception>
    public static async Task TakeOwnForTextsAsync(this IMembersDbContext db, Guid memberId, long revision, CancellationToken cancelToken)
    {
        if (revision < (await db.TakeOwnAsync(memberId, cancelToken)).TextsClearedRevision)
            throw Errors.ProfileChanged();
    }
}
