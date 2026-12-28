using CommonLibraries;
using LetsDate.Common;
using LetsDate.Common.Models;
using LetsDate.Common.Services.Saving;
using LetsDate.Common.Services.Transactions;
using LetsDate.Common.Settings;
using LetsDate.Services.Members.Models.Members;
using LetsDate.Services.Members.Models.Members.DTOs;
using LetsDate.Services.Members.Settings;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace LetsDate.Services.Members.Services.Members;

internal sealed class MemberService(IMembersDbContext db, IMemberReader reader, MemberFilter filter, ITransactionService transactions,
    IOptionsMonitor<ProfileSettings> settings, TimeProvider time) : IMemberService
{
    public async Task CreateAsync(Guid accountId, CreateMemberDTO input, CancellationToken cancelToken)
    {
        if (input.BirthDate < MemberLimits.EarliestBirthDate)
            throw Errors.InvalidField(nameof(input.BirthDate), "Enter your date of birth.");
        // Counted from yesterday, because somewhere it is still the day before. So nobody gets in who is 17 where they live.
        var now = time.GetUtcNow().UtcDateTime;
        if (input.BirthDate > DateOnly.FromDateTime(now).AddDays(-1).AddYears(-MemberLimits.MinAge))
            throw Errors.MemberTooYoung();
        if (await existsAsync())
            return;
        var member = new Member
        {
            Id = accountId,
            KnownAs = Texts.OneLine(input.KnownAs),
            BirthDate = input.BirthDate,
            Gender = input.Gender,
            City = Texts.OneLine(input.City),
            Country = input.Country,
            CreatedAt = now,
            LastActiveAt = now
        };
        db.Members.Add(member);
        try
        {
            await db.SaveDespiteDeadlocksAsync(cancelToken);
        }
        catch (DbUpdateException ex) when (!ex.IsDeadlock())
        {
            // The same form twice at the same moment. The context forgets the row, or the caller would save it once more.
            db.Members.Entry(member).State = EntityState.Detached;
            if (!await existsAsync())
                throw;
        }

        Task<bool> existsAsync() => db.Members.AnyAsync(m => m.Id == accountId, cancelToken);
    }

    public async Task<PaginationDTO<MemberCardDTO>> ListAsync(Guid readerId, QueryMemberDTO query, CancellationToken cancelToken)
    {
        var fits = await filter.CreateAsync(readerId, query, cancelToken);
        return await reader.ListCardsAsync(readerId, members => InOrder(fits(members), query.OrderBy), query, cancelToken);
    }

    // The id decides between equal times, so that nobody is on two pages.
    internal static IQueryable<Member> InOrder(IQueryable<Member> members, MemberOrder order) => order == MemberOrder.Created
        ? members.OrderByDescending(m => m.CreatedAt).ThenByDescending(m => m.Id)
        : members.OrderByDescending(m => m.LastActiveAt).ThenByDescending(m => m.Id);

    public async Task<MemberDTO> GetAsync(Guid memberId, Guid readerId, CancellationToken cancelToken) =>
        (await reader.ListProfilesAsync(readerId, members => members.Where(m => m.Id == memberId), cancelToken)).SingleOrDefault()
        ?? throw MemberVisibilityExtensions.NoSuchMember();

    // The filter of the endpoint has seen the row, so the account was deleted a moment ago.
    public async Task<OwnMemberDTO> GetOwnAsync(Guid memberId, CancellationToken cancelToken) =>
        await reader.GetOwnAsync(memberId, cancelToken) ?? throw Errors.LoginRequired();

    public async Task<OwnMemberDTO> UpdateOwnAsync(Guid memberId, UpdateMemberDTO input, CancellationToken cancelToken)
    {
        var (knownAs, facts, parts) = (Texts.OneLine(input.KnownAs), input.Facts, settings.CurrentValue.Parts);
        var work = Texts.OneLine(facts.Work ?? "");
        var languages = string.Join(',', facts.Languages?.Distinct() ?? []);
        await transactions.RunAsync(async () =>
        {
            await db.TakeOwnForTextsAsync(memberId, input.Revision, cancelToken);
            await db.Members.Where(m => m.Id == memberId).ExecuteUpdateAsync(member =>
            {
                member.SetProperty(m => m.KnownAs, knownAs)
                    .SetProperty(m => m.SearchName, Texts.ForSearch(knownAs))
                    .SetProperty(m => m.City, Texts.OneLine(input.City))
                    .SetProperty(m => m.Country, input.Country)
                    .SetProperty(m => m.AboutMe, Texts.Lines(input.AboutMe));
                if (parts.Height)
                    member.SetProperty(m => m.HeightCm, facts.HeightCm);
                if (parts.Work)
                    member.SetProperty(m => m.Work, work.Length > 0 ? work : null);
                if (parts.Education)
                    member.SetProperty(m => m.Education, facts.Education);
                if (parts.LookingFor)
                    member.SetProperty(m => m.LookingFor, facts.LookingFor);
                if (parts.Drinking)
                    member.SetProperty(m => m.Drinking, facts.Drinking);
                if (parts.Smoking)
                    member.SetProperty(m => m.Smoking, facts.Smoking);
                if (parts.Children)
                    member.SetProperty(m => m.Children, facts.Children);
                if (parts.Pets)
                    member.SetProperty(m => m.Pets, facts.Pets);
                if (parts.Languages)
                    member.SetProperty(m => m.Languages, languages.Length > 0 ? languages : null);
            }, cancelToken);
        }, cancelToken);
        return await GetOwnAsync(memberId, cancelToken);
    }
}
