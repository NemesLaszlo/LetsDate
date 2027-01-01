using LetsDate.Common.Services.Accounts;
using LetsDate.Services.Members.Models.Members;

namespace LetsDate.Services.Members.Services.Members;

internal sealed class MemberVisibility(ICurrentMember current, IAccountQuery accounts, IMembersDbContext db) : IMemberVisibility
{
    public async Task<IQueryable<Member>> VisibleToAsync(Guid viewerId, CancellationToken cancelToken)
    {
        // A query of its own. As a condition in the one below, SQL Server chose a plan for Discover that took several times as long.
        if (await current.GetStatusAsync(viewerId, cancelToken) != MemberStatus.Active)
            return db.Members.Where(_ => false);
        // Two conditions for the blocks and not one with "or": each then finds its rows by the key of the table.
        return db.Members
            .Join(accounts.Accounts.Where(a => !a.Disabled), m => m.Id, a => a.Id, (member, _) => member)
            .Where(m => m.State == MemberState.Active && m.Id != viewerId
                && !db.MemberBlocks.Any(b => b.BlockerId == viewerId && b.BlockedId == m.Id)
                && !db.MemberBlocks.Any(b => b.BlockerId == m.Id && b.BlockedId == viewerId));
    }
}
