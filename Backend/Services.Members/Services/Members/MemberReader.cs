using System.Linq.Expressions;
using CommonLibraries;
using CommonLibraries.Core.Pagination;
using LetsDate.Common.Services.Accounts;
using LetsDate.Common.Settings;
using LetsDate.Services.Members.Models.Likes.DTOs;
using LetsDate.Services.Members.Models.Members;
using LetsDate.Services.Members.Models.Members.DTOs;
using LetsDate.Services.Members.Models.Photos;
using LetsDate.Services.Members.Models.Photos.DTOs;
using LetsDate.Services.Members.Models.Profile;
using LetsDate.Services.Members.Models.Profile.DTOs;
using LetsDate.Services.Members.Services.Profile;
using LetsDate.Services.Members.Settings;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace LetsDate.Services.Members.Services.Members;

internal sealed class MemberReader(IMembersDbContext db, IMemberVisibility visibility, IAccountQuery accounts, IOptionsMonitor<ProfileSettings> settings,
    TimeProvider time) : IMemberReader
{
    /// <summary>What belongs to some members in other tables, each in the order in which pages show it.</summary>
    private sealed record Details(ILookup<Guid, MemberAnswer> Answers, ILookup<Guid, InterestDTO> Interests, ILookup<Guid, Photo> Photos);

    /// <summary>What a card needs of a member.</summary>
    internal sealed record CardRow(Guid Id, string KnownAs, DateOnly BirthDate, string City, Country Country, Guid? MainPhotoId, DateTime LastActiveAt,
        bool LikedByMe);

    /// <summary>What a profile needs of a member, without what is in other tables.</summary>
    internal sealed record ProfileRow(Member Member, bool LikedByMe, bool LikesMe);

    public async Task<PaginationDTO<MemberCardDTO>> ListCardsAsync(Guid viewerId, Func<IQueryable<Member>, IQueryable<Member>> choose,
        IPaginationInput page, CancellationToken cancelToken)
    {
        var found = choose(await visibility.VisibleToAsync(viewerId, cancelToken));
        var rows = await readRowsAsync(viewerId, found, page, cancelToken);

        var cards = rows.Items.Select(m => new MemberCardDTO
        {
            Id = m.Id,
            KnownAs = m.KnownAs,
            Age = ageOf(m.BirthDate),
            City = m.City,
            Country = m.Country,
            MainPhotoId = m.MainPhotoId,
            LastActiveAt = m.LastActiveAt,
            LikedByMe = m.LikedByMe
        });
        return new() { Offset = rows.Offset, Count = rows.Count, TotalItemCount = rows.TotalItemCount, Items = [.. cards] };
    }

    public async Task<PaginationDTO<LikedMemberDTO>> ListLikesAsync(Guid viewerId, IQueryable<Member> found, IPaginationInput page,
        CancellationToken cancelToken)
    {
        var rows = await readRowsAsync(viewerId, found, page, cancelToken);

        // This is asked only for the members of the page. As a part of the query above, SQL Server read all likes that there are for it.
        var ids = rows.Items.Select(m => m.Id).ToArray();
        var likesMe = await db.MemberLikes
            .Where(l => l.TargetId == viewerId && ids.Contains(l.SourceId))
            .Select(l => l.SourceId)
            .ToHashSetAsync(cancelToken);

        var cards = rows.Items.Select(m => new LikedMemberDTO
        {
            Id = m.Id,
            KnownAs = m.KnownAs,
            Age = ageOf(m.BirthDate),
            City = m.City,
            Country = m.Country,
            MainPhotoId = m.MainPhotoId,
            LastActiveAt = m.LastActiveAt,
            LikedByMe = m.LikedByMe,
            Mutual = m.LikedByMe && likesMe.Contains(m.Id)
        });
        return new() { Offset = rows.Offset, Count = rows.Count, TotalItemCount = rows.TotalItemCount, Items = [.. cards] };
    }

    private async Task<PaginationDTO<CardRow>> readRowsAsync(Guid viewerId, IQueryable<Member> found, IPaginationInput page,
        CancellationToken cancelToken)
    {
        var offset = page.Offset ?? 0;
        var count = page.Count ?? PageLimits.DefaultCount;

        return new()
        {
            Offset = offset,
            Count = count,
            TotalItemCount = await found.CountAsync(cancelToken),
            Items = await SelectCards(found, viewerId, offset, count).ToArrayAsync(cancelToken)
        };
    }

    public async Task<IReadOnlyList<MemberDTO>> ListProfilesAsync(Guid viewerId, Func<IQueryable<Member>, IQueryable<Member>> choose,
        CancellationToken cancelToken)
    {
        var rows = await SelectProfiles(choose(await visibility.VisibleToAsync(viewerId, cancelToken)), viewerId).ToArrayAsync(cancelToken);
        var details = await readDetailsAsync([.. rows.Select(r => r.Member.Id)], cancelToken);
        return
        [
            .. rows.Select(row => new MemberDTO
            {
                Id = row.Member.Id,
                KnownAs = row.Member.KnownAs,
                Age = ageOf(row.Member.BirthDate),
                Gender = row.Member.Gender,
                City = row.Member.City,
                Country = row.Member.Country,
                MainPhotoId = row.Member.MainPhotoId,
                AboutMe = row.Member.AboutMe,
                Facts = factsOf(row.Member),
                Answers = answersOf(details, row.Member.Id),
                Interests = interestsOf(details, row.Member.Id),
                CreatedAt = row.Member.CreatedAt,
                Photos =
                [
                    .. details.Photos[row.Member.Id].Where(p => p.State == PhotoState.Approved).Select(p => new MemberPhotoDTO { Id = p.Id, Size = p.Size })
                ],
                LastActiveAt = row.Member.LastActiveAt,
                LikedByMe = row.LikedByMe,
                LikesMe = row.LikesMe
            })
        ];
    }

    public async Task<OwnMemberDTO?> GetOwnAsync(Guid memberId, CancellationToken cancelToken)
    {
        var member = await db.Members.AsNoTracking().SingleOrDefaultAsync(m => m.Id == memberId, cancelToken);
        if (member == null)
            return null;
        var details = await readDetailsAsync([memberId], cancelToken);
        return new()
        {
            Id = member.Id,
            Revision = member.Revision,
            KnownAs = member.KnownAs,
            BirthDate = member.BirthDate,
            Age = ageOf(member.BirthDate),
            Gender = member.Gender,
            City = member.City,
            Country = member.Country,
            MainPhotoId = member.MainPhotoId,
            AboutMe = member.AboutMe,
            Facts = factsOf(member),
            Answers =
            [
                .. details.Answers[memberId].Select(a => new OwnAnswerDTO { QuestionId = a.QuestionId, Question = a.QuestionText, Answer = a.Answer })
            ],
            Interests = [.. details.Interests[memberId]],
            Photos = [.. details.Photos[memberId].Select(photoOf)],
            State = member.State,
            SuspendedReason = member.SuspendedReason,
            CreatedAt = member.CreatedAt,
            LastActiveAt = member.LastActiveAt
        };
    }

    public async Task<MemberForModeratorsDTO?> GetForModeratorsAsync(Guid memberId, CancellationToken cancelToken)
    {
        var row = await db.Members.AsNoTracking().Where(m => m.Id == memberId)
            .Join(accounts.Accounts, m => m.Id, a => a.Id, (member, account) => new { Member = member, account.UserName }).SingleOrDefaultAsync(cancelToken);
        if (row == null)
            return null;
        var details = await readDetailsAsync([memberId], cancelToken);
        return new()
        {
            Id = row.Member.Id,
            UserName = row.UserName,
            KnownAs = row.Member.KnownAs,
            Age = ageOf(row.Member.BirthDate),
            Gender = row.Member.Gender,
            City = row.Member.City,
            Country = row.Member.Country,
            MainPhotoId = row.Member.MainPhotoId,
            AboutMe = row.Member.AboutMe,
            Facts = factsOf(row.Member),
            Answers = answersOf(details, memberId),
            Interests = interestsOf(details, memberId),
            CreatedAt = row.Member.CreatedAt,
            Photos = [.. details.Photos[memberId].Select(photoOf)],
            State = row.Member.State,
            SuspendedReason = row.Member.SuspendedReason
        };
    }

    /// <summary>The query for one page. The test that measures it uses it too.</summary>
    internal IQueryable<CardRow> SelectCards(IQueryable<Member> found, Guid viewerId, int offset, int count) =>
        skip(found, offset).Take(count).Select(m => new CardRow(m.Id, m.KnownAs, m.BirthDate, m.City, m.Country, m.MainPhotoId, m.LastActiveAt,
            db.MemberLikes.Any(l => l.SourceId == viewerId && l.TargetId == m.Id)));

    /// <summary>The query for whole profiles. The test that measures it uses it too.</summary>
    internal IQueryable<ProfileRow> SelectProfiles(IQueryable<Member> found, Guid viewerId) => found.AsNoTracking().Select(m => new ProfileRow(m,
        db.MemberLikes.Any(l => l.SourceId == viewerId && l.TargetId == m.Id),
        db.MemberLikes.Any(l => l.SourceId == m.Id && l.TargetId == viewerId)));

    /// <summary>
    /// Leaves out the first members. The Skip of Entity Framework would make a parameter of the number, and SQL Server would use the plan of the
    /// first page for all others. As a constant, each number gets a plan of its own.
    /// </summary>
    private static IQueryable<Member> skip(IQueryable<Member> members, int offset)
    {
        Expression<Func<int>> constant = () => EF.Constant(offset);
        return members.Provider.CreateQuery<Member>(Expression.Call(typeof(Queryable), nameof(Queryable.Skip), [typeof(Member)], members.Expression,
            constant.Body));
    }

    private async Task<Details> readDetailsAsync(Guid[] memberIds, CancellationToken cancelToken)
    {
        var answers = await db.MemberAnswers.AsNoTracking().Where(a => memberIds.Contains(a.MemberId)).OrderBy(a => a.Position).ToArrayAsync(cancelToken);
        var interests = await db.MemberInterests.Where(i => memberIds.Contains(i.MemberId))
            .Join(db.Interests, i => i.InterestId, i => i.Id, (own, interest) => new { own.MemberId, interest.Id, interest.Name }).ToArrayAsync(cancelToken);
        var photos = await db.Photos.AsNoTracking().Where(p => memberIds.Contains(p.MemberId)).OrderBy(p => p.Position).ThenBy(p => p.Id)
            .ToArrayAsync(cancelToken);
        return new(answers.ToLookup(a => a.MemberId),
            interests.InAlphabet(i => i.Name).ToLookup(i => i.MemberId, i => new InterestDTO { Id = i.Id, Name = i.Name }),
            photos.ToLookup(p => p.MemberId));
    }

    private int ageOf(DateOnly birthDate)
    {
        var today = DateOnly.FromDateTime(time.GetUtcNow().UtcDateTime);
        var age = today.Year - birthDate.Year;
        return birthDate > today.AddYears(-age) ? age - 1 : age;
    }

    private MemberFactsDTO factsOf(Member member)
    {
        var parts = settings.CurrentValue.Parts;
        return new()
        {
            HeightCm = parts.Height ? member.HeightCm : null,
            Work = parts.Work ? member.Work : null,
            Education = parts.Education ? member.Education : null,
            LookingFor = parts.LookingFor ? member.LookingFor : null,
            Drinking = parts.Drinking ? member.Drinking : null,
            Smoking = parts.Smoking ? member.Smoking : null,
            Children = parts.Children ? member.Children : null,
            Pets = parts.Pets ? member.Pets : null,
            Languages = parts.Languages ? member.Languages?.Split(',').Select(Enum.Parse<Language>).ToArray() : null
        };
    }

    private static MemberAnswerDTO[] answersOf(Details details, Guid memberId) =>
        [.. details.Answers[memberId].Select(a => new MemberAnswerDTO { Question = a.QuestionText, Answer = a.Answer })];

    private static string[] interestsOf(Details details, Guid memberId) => [.. details.Interests[memberId].Select(i => i.Name)];

    private static PhotoDTO photoOf(Photo photo) => new()
    {
        Id = photo.Id,
        State = photo.State,
        Position = photo.Position,
        Size = photo.Size,
        CreatedAt = photo.CreatedAt,
        RejectReason = photo.RejectReason
    };
}
