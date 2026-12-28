using LetsDate.Common.Services.Accounts;
using LetsDate.Services.Members.Models.Discover;
using LetsDate.Services.Members.Models.Discover.DTOs;
using LetsDate.Services.Members.Models.Members;
using LetsDate.Services.Members.Models.Members.DTOs;
using LetsDate.Services.Members.Services.Members;
using LetsDate.Services.Members.Settings;
using Microsoft.EntityFrameworkCore;

namespace LetsDate.Services.Members.Services.Discover;

internal sealed class DiscoverService(IMembersDbContext db, IMemberReader reader, IMemberVisibility visibility, MemberFilter filter,
    IAccountQuery accounts, TimeProvider time) : IDiscoverService
{
    public async Task<IReadOnlyList<MemberDTO>> ListAsync(Guid readerId, QueryDiscoverDTO query, CancellationToken cancelToken)
    {
        var fits = await filter.CreateAsync(readerId, query, cancelToken);

        return await reader.ListProfilesAsync(readerId, visible => SelectNext(fits(visible), readerId, query.Count), cancelToken);
    }

    /// <summary>Picks the next ones of these members. The speed test measures this query too.</summary>
    internal IQueryable<Member> SelectNext(IQueryable<Member> members, Guid readerId, int count)
    {
        // Whom the reader has chosen already
        var since = time.GetUtcNow().UtcDateTime - DiscoverLimits.PassPeriod;
        var liked = db.MemberLikes.Where(l => l.SourceId == readerId).Select(l => l.TargetId);
        var passed = db.MemberPasses.Where(p => p.MemberId == readerId && p.CreatedAt > since).Select(p => p.TargetId);
        var chosen = liked.Concat(passed);

        // Everybody here is active, so the condition in the order changes nothing. But no index has this order, so the database reads everybody
        // who fits at once. It would otherwise walk through an index until it has found enough. For somebody who chose nearly everybody, that is
        // the whole table, and SQL Server took seconds.
        return members
            .Where(m => m.MainPhotoId != null && !chosen.Contains(m.Id))
            .OrderByDescending(m => m.State == MemberState.Active ? m.LastActiveAt : (DateTime?)null)
            .ThenByDescending(m => m.Id)
            .Take(count);
    }

    public async Task PassAsync(Guid readerId, Guid memberId, CancellationToken cancelToken)
    {
        await visibility.EnsureVisibleAsync(readerId, memberId, cancelToken);

        // The time of a pass that is there starts anew.
        var now = time.GetUtcNow().UtcDateTime;
        var renewed = await passOf(readerId, memberId).ExecuteUpdateAsync(pass => pass.SetProperty(p => p.CreatedAt, now), cancelToken);
        if (renewed > 0)
            return;

        var added = new MemberPass { MemberId = readerId, TargetId = memberId, CreatedAt = now };
        await accounts.SaveForAsync(readerId,
            () => db.AddOnceAsync(db.MemberPasses, added, passOf(readerId, memberId), memberId, cancelToken), cancelToken);
    }

    public Task UndoPassAsync(Guid readerId, Guid memberId, CancellationToken cancelToken) =>
        passOf(readerId, memberId).ExecuteDeleteAsync(cancelToken);

    private IQueryable<MemberPass> passOf(Guid readerId, Guid memberId) =>
        db.MemberPasses.Where(p => p.MemberId == readerId && p.TargetId == memberId);
}
