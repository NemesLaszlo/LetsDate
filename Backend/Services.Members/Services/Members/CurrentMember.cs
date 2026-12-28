using LetsDate.Services.Members.Models.Members;
using Microsoft.EntityFrameworkCore;

namespace LetsDate.Services.Members.Services.Members;

internal sealed class CurrentMember(IMembersDbContext db) : ICurrentMember
{
    public async Task<MemberStatus> GetStatusAsync(Guid accountId, CancellationToken cancelToken) =>
        await db.Members.Where(m => m.Id == accountId).Select(m => (MemberState?)m.State).SingleOrDefaultAsync(cancelToken) switch
        {
            null => MemberStatus.NoProfile,
            MemberState.Active => MemberStatus.Active,
            _ => MemberStatus.Suspended
        };
}
