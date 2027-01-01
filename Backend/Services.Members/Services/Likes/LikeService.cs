using CommonLibraries;
using LetsDate.Common;
using LetsDate.Common.Services.Accounts;
using LetsDate.Common.Services.Transactions;
using LetsDate.Services.Members.Models.Likes;
using LetsDate.Services.Members.Models.Likes.DTOs;
using LetsDate.Services.Members.Models.Members;
using LetsDate.Services.Members.Services.Members;
using LetsDate.Services.Members.Services.Notifications;
using Microsoft.EntityFrameworkCore;

namespace LetsDate.Services.Members.Services.Likes;

internal sealed class LikeService(IMembersDbContext db, IMemberReader reader, IMemberVisibility visibility, IAccountQuery accounts,
    ITransactionService transactions, IMemberNotifier notifier, TimeProvider time) : ILikeService
{
    public async Task<PaginationDTO<LikedMemberDTO>> ListAsync(Guid readerId, QueryLikeDTO query, CancellationToken cancelToken)
    {
        var visible = await visibility.VisibleToAsync(readerId, cancelToken);
        var found = SelectList(visible, readerId, query.List);

        return await reader.ListLikesAsync(readerId, found, query, cancelToken);
    }

    /// <summary>Picks the members of a list and puts them in its order. The speed test measures this query too.</summary>
    internal IQueryable<Member> SelectList(IQueryable<Member> members, Guid readerId, LikeList list)
    {
        var given = db.MemberLikes.Where(l => l.SourceId == readerId).Select(l => new { MemberId = l.TargetId, l.CreatedAt });
        var received = db.MemberLikes.Where(l => l.TargetId == readerId).Select(l => new { MemberId = l.SourceId, l.CreatedAt });

        // The second of the two likes made it mutual, so its time counts.
        var mutual = given.Join(received, g => g.MemberId, r => r.MemberId,
            (g, r) => new { g.MemberId, CreatedAt = g.CreatedAt > r.CreatedAt ? g.CreatedAt : r.CreatedAt });

        var likes = list switch
        {
            LikeList.Liked => given,
            LikeList.LikedBy => received,
            _ => mutual
        };

        // The id decides between equal times, so that nobody is on two pages.
        return members
            .Join(likes, m => m.Id, l => l.MemberId, (member, like) => new { Member = member, like.CreatedAt })
            .OrderByDescending(x => x.CreatedAt)
            .ThenByDescending(x => x.Member.Id)
            .Select(x => x.Member);
    }

    public async Task<LikeDTO> LikeAsync(Guid readerId, Guid memberId, CancellationToken cancelToken)
    {
        if (memberId == readerId)
            throw Errors.InvalidField(nameof(LikeMemberDTO.MemberId), "You cannot like yourself.");

        await visibility.EnsureVisibleAsync(readerId, memberId, cancelToken);

        var isNew = false;
        await accounts.SaveForAsync(readerId, async () => isNew = await saveAsync(readerId, memberId, cancelToken), cancelToken);

        // The like is stored now. Nothing below can be canceled, because the other member has to be told even when the browser is gone.
        // A block takes the like of the same person away. When the reader blocked the member in another tab meanwhile, the block did not find
        // this like yet.
        var isBlocked = await db.MemberBlocks.AnyAsync(b => b.BlockerId == readerId && b.BlockedId == memberId, CancellationToken.None);
        if (isBlocked)
        {
            await RemoveAsync(readerId, memberId, CancellationToken.None);
            throw MemberVisibilityExtensions.NoSuchMember();
        }

        // This is read after the commit. When two people like each other at the same moment, neither transaction sees the like of the other one,
        // and nobody would learn that it is mutual.
        var isMutual = await isLikedByAsync(readerId, memberId);

        if (isNew && isMutual)
            await notifyAsync(readerId, memberId);

        return new() { Mutual = isMutual };
    }

    public Task RemoveAsync(Guid readerId, Guid memberId, CancellationToken cancelToken) =>
        likeOf(readerId, memberId).ExecuteDeleteAsync(cancelToken);

    /// <summary>Stores the like and says whether it is new.</summary>
    private async Task<bool> saveAsync(Guid readerId, Guid memberId, CancellationToken cancelToken)
    {
        var isNew = false;

        await transactions.RunAsync(async () =>
        {
            await db.MemberPasses.Where(p => p.MemberId == readerId && p.TargetId == memberId).ExecuteDeleteAsync(cancelToken);

            var like = new MemberLike { SourceId = readerId, TargetId = memberId, CreatedAt = time.GetUtcNow().UtcDateTime };
            isNew = await db.AddOnceAsync(db.MemberLikes, like, likeOf(readerId, memberId), memberId, cancelToken);
        }, cancelToken);

        return isNew;
    }

    /// <summary>Whether the member likes the reader. It is also false for a member who is hidden from the reader, so that a block does not show.</summary>
    private async Task<bool> isLikedByAsync(Guid readerId, Guid memberId)
    {
        var visible = await visibility.VisibleToAsync(readerId, CancellationToken.None);

        return await visible
            .Where(m => m.Id == memberId)
            .AnyAsync(m => db.MemberLikes.Any(l => l.SourceId == m.Id && l.TargetId == readerId), CancellationToken.None);
    }

    private async Task notifyAsync(Guid readerId, Guid memberId)
    {
        var knownAs = await db.Members.Where(m => m.Id == readerId).Select(m => m.KnownAs).SingleAsync(CancellationToken.None);

        await notifier.MatchedAsync(memberId, readerId, knownAs);
    }

    private IQueryable<MemberLike> likeOf(Guid readerId, Guid memberId) =>
        db.MemberLikes.Where(l => l.SourceId == readerId && l.TargetId == memberId);
}
