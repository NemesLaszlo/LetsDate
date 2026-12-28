using CommonLibraries;
using LetsDate.Common;
using LetsDate.Common.Models;
using LetsDate.Common.Services.Accounts;
using LetsDate.Services.Members;
using LetsDate.Services.Members.Services.Members;
using LetsDate.Services.Safety.Models.Moderation.DTOs;
using LetsDate.Services.Safety.Models.Reports;
using Microsoft.EntityFrameworkCore;

namespace LetsDate.Services.Safety.Services.Moderation;

internal sealed class ModerationMemberService(IMembersDbContext members, IAccountQuery accounts, IMemberReader reader, ISafetyDbContext db)
    : IModerationMemberService
{
    public async Task<PaginationDTO<ModerationMemberCardDTO>> ListAsync(QueryModerationMemberDTO query, CancellationToken cancelToken)
    {
        var found = members.Members.Join(accounts.Accounts, m => m.Id, a => a.Id, (member, account) => new { Member = member, Account = account });
        if (query.State is { } state)
            found = found.Where(f => f.Member.State == state);
        if (Texts.ForSearch(query.Search ?? "") is { Length: > 0 } search)
            found = found.Where(f => f.Member.SearchName.Contains(search) || f.Account.SearchName.Contains(search));
        return new()
        {
            Offset = query.Offset ?? 0,
            Count = query.Count!.Value,
            TotalItemCount = await found.CountAsync(cancelToken),
            Items = await found.OrderBy(f => f.Member.SearchName).ThenBy(f => f.Member.Id).Skip(query.Offset ?? 0).Take(query.Count.Value)
                .Select(f => new ModerationMemberCardDTO
                {
                    Id = f.Member.Id,
                    UserName = f.Account.UserName,
                    KnownAs = f.Member.KnownAs,
                    State = f.Member.State
                }).ToArrayAsync(cancelToken)
        };
    }

    public async Task<ModerationMemberDTO> GetAsync(Guid memberId, Guid readerId, CancellationToken cancelToken)
    {
        var member = await reader.GetForModeratorsAsync(memberId, cancelToken) ?? throw Errors.NotFound("There is no such member.");
        // Moderators do not learn that somebody reported them, and not what became of their own report.
        var reports = memberId == readerId ? [] : await db.Reports.Where(r => r.ReportedMemberId == memberId && (r.ReporterId == null || r.ReporterId != readerId))
            .Select(r => r.State).ToArrayAsync(cancelToken);
        return new()
        {
            Member = member,
            OpenReports = reports.Count(state => state == ReportState.Open),
            ClosedReports = reports.Count(state => state == ReportState.Closed)
        };
    }
}
