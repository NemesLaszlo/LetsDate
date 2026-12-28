using LetsDate.Common;
using LetsDate.Common.Models;
using LetsDate.Common.Services.Accounts;
using LetsDate.Common.Services.Transactions;
using LetsDate.Services.Members.Models.Members;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Query;

namespace LetsDate.Services.Members.Services.Members;

internal sealed class MemberModerationService(IMembersDbContext db, IAccountQuery accounts, ITransactionService transactions) : IMemberModerationService
{
    public Task SuspendAsync(Guid memberId, string reason, Moderator moderator, CancellationToken cancelToken)
    {
        reason = Texts.Lines(reason);
        return changeAsync(memberId, moderator, m => m
            .SetProperty(x => x.State, MemberState.Suspended)
            .SetProperty(x => x.SuspendedReason, reason), cancelToken);
    }

    public Task ReinstateAsync(Guid memberId, Moderator moderator, CancellationToken cancelToken) => changeAsync(memberId, moderator, m => m
        .SetProperty(x => x.State, MemberState.Active)
        .SetProperty(x => x.SuspendedReason, (string?)null), cancelToken);

    public Task ClearTextsAsync(Guid memberId, Moderator moderator, CancellationToken cancelToken) => transactions.RunAsync(async () =>
    {
        await changeAsync(memberId, moderator, m => m
            .SetProperty(x => x.KnownAs, Member.ClearedName)
            .SetProperty(x => x.SearchName, Texts.ForSearch(Member.ClearedName))
            .SetProperty(x => x.City, "")
            .SetProperty(x => x.AboutMe, "")
            .SetProperty(x => x.Work, (string?)null)
            .SetProperty(x => x.TextsClearedRevision, x => x.Revision), cancelToken);
        await db.MemberAnswers.Where(a => a.MemberId == memberId).ExecuteDeleteAsync(cancelToken);
    }, cancelToken);

    public Task RejectPhotoAsync(Guid photoId, string reason, Moderator moderator, CancellationToken cancelToken) => throw Errors.NotBuiltYet();

    private Task changeAsync(Guid memberId, Moderator moderator, Action<UpdateSettersBuilder<Member>> change, CancellationToken cancelToken) =>
        transactions.RunAsync(async () =>
        {
            if (await db.TakeAsync(memberId, cancelToken) == null)
                throw Errors.NotFound("There is no such member.");
            // Read in here and not before: somebody can be given a permission while the page of the moderator is open.
            if (memberId == moderator.Id
                || !moderator.IsAdministrator && await accounts.Accounts.AnyAsync(a => a.Id == memberId && a.HasPermissions, cancelToken))
                throw Errors.Forbidden();
            await db.Members.Where(m => m.Id == memberId).ExecuteUpdateAsync(change, cancelToken);
        }, cancelToken);
}
