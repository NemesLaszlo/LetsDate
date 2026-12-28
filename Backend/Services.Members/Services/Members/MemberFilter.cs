using LetsDate.Services.Members.Models.Members;
using LetsDate.Services.Members.Models.Members.DTOs;
using LetsDate.Services.Members.Settings;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace LetsDate.Services.Members.Services.Members;

/// <summary>Turns what somebody searches for into conditions. The list and Discover have the same ones.</summary>
internal sealed class MemberFilter(IMembersDbContext db, IOptionsMonitor<ProfileSettings> settings, TimeProvider time)
{
    /// <summary>The conditions. They say nothing about who sees whom.</summary>
    /// <param name="readerId">Who searches. Without a country or a gender in the filter, their own profile decides.</param>
    /// <param name="filter">What they search for.</param>
    /// <param name="cancelToken">Stops the work.</param>
    public async Task<Func<IQueryable<Member>, IQueryable<Member>>> CreateAsync(Guid readerId, MemberFilterDTO filter, CancellationToken cancelToken)
    {
        // Null only when the account was deleted a moment ago, and then the reader sees nobody.
        var reader = await db.Members.Where(m => m.Id == readerId).Select(m => new { m.Country, m.Gender }).SingleOrDefaultAsync(cancelToken);
        var country = filter.Country switch
        {
            null => reader?.Country,
            MemberFilterDTO.AnyCountry => null,
            _ => Enum.Parse<Country>(filter.Country)
        };
        Gender[] genders = filter.Gender is { Length: > 0 }
            ? [.. filter.Gender.Distinct()]
            : [reader?.Gender == Gender.Male ? Gender.Female : Gender.Male];
        var lookingFor = settings.CurrentValue.Parts.LookingFor ? filter.LookingFor : null;
        var interests = filter.Interests?.Distinct().ToArray() ?? [];
        var today = DateOnly.FromDateTime(time.GetUtcNow().UtcDateTime);
        return members =>
        {
            if (country != null)
                members = members.Where(m => m.Country == country);
            if (genders is [var gender]) // both are everybody
                members = members.Where(m => m.Gender == gender);
            if (filter.MinAge is { } min)
            {
                var youngest = today.AddYears(-min);
                members = members.Where(m => m.BirthDate <= youngest);
            }
            if (filter.MaxAge is { } max)
            {
                var tooOld = today.AddYears(-max - 1);
                members = members.Where(m => m.BirthDate > tooOld);
            }
            if (lookingFor != null)
                members = members.Where(m => m.LookingFor == lookingFor);
            if (interests.Length > 0)
                members = members.Where(m => db.MemberInterests.Any(i => i.MemberId == m.Id && interests.Contains(i.InterestId)));
            return members;
        };
    }
}
