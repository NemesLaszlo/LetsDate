using CommonLibraries;
using LetsDate.Common.Models;
using LetsDate.Common.Settings;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace LetsDate.Services.Members.Models.Members;

/// <summary>
/// The profile of an account. An account without this row can sign in, but nobody finds it and it cannot use the pages of the members.
/// </summary>
/// <remarks>
/// This row is the lock of the profile. Two tabs, a moderator and a second server can change photos, answers and interests at the same
/// moment. So whoever changes one of them first raises <see cref="Revision"/>, which holds the row until the end of the transaction, and
/// only then looks at the limits and at the main photo.
/// </remarks>
public class Member : DbModel<Member>
{
    /// <summary>The display name after a moderator cleared the texts.</summary>
    public const string ClearedName = "Member";

    /// <summary>The id of the account.</summary>
    public required Guid Id { get; init; }

    /// <summary>The name that others see. Not the user name, which is half of the login.</summary>
    public required string KnownAs
    {
        get;
        set => (field, SearchName) = (value, Texts.ForSearch(value));
    }

    /// <summary>
    /// The display name as <see cref="Texts.ForSearch"/> makes it. Moderators search in it and see the members in this order.
    /// <c>ExecuteUpdateAsync</c> goes past the property above, so it has to set both.
    /// </summary>
    public string SearchName { get; private set; } = "";

    /// <summary>Never changes after the registration, because the check of the age would be worth nothing.</summary>
    public required DateOnly BirthDate { get; init; }

    /// <summary>Never changes after the registration.</summary>
    public required Gender Gender { get; init; }

    /// <summary>The town, as the member writes it. Empty only after a moderator cleared the texts.</summary>
    public required string City { get; set; }

    public required Country Country { get; set; }

    /// <summary>What the member writes about themselves, perhaps empty.</summary>
    public string AboutMe { get; set; } = "";

    public int? HeightCm { get; set; }

    public string? Work { get; set; }

    public Education? Education { get; set; }

    public LookingFor? LookingFor { get; set; }

    public Habit? Drinking { get; set; }

    public Habit? Smoking { get; set; }

    public Children? Children { get; set; }

    public Pets? Pets { get; set; }

    /// <summary>The languages that the member speaks: their two-letter codes, separated by commas, such as <c>en,hu</c>.</summary>
    public string? Languages { get; set; }

    public MemberState State { get; set; }

    /// <summary>Why a moderator suspended the member, who reads it. Null while the member is active.</summary>
    public string? SuspendedReason { get; set; }

    /// <summary>
    /// The first approved photo in the member's order, or null. It is no foreign key: photos point to their member, and two tables that
    /// point to each other could be neither copied nor cleared by the database commands.
    /// </summary>
    public Guid? MainPhotoId { get; set; }

    /// <summary>Has no meaning of its own. Raising it takes the row, see the remarks of the class.</summary>
    public long Revision { get; set; }

    /// <summary>
    /// The <see cref="Revision"/> at which a moderator last cleared the texts, or 0. A page with an older one still shows the old texts and may
    /// not save them.
    /// </summary>
    public long TextsClearedRevision { get; set; }

    public required DateTime CreatedAt { get; init; }

    /// <summary>When the member last used the application. Written every few minutes only.</summary>
    public required DateTime LastActiveAt { get; set; }

    protected override void OnModelCreating(EntityTypeBuilder<Member> builder)
    {
        builder.Property(m => m.Id).ValueGeneratedNever();
        builder.Property(m => m.KnownAs).HasMaxLength(MemberLimits.NameLength);
        builder.Property(m => m.SearchName).HasMaxLength(MemberLimits.SearchNameLength);
        builder.Property(m => m.City).HasMaxLength(MemberLimits.CityLength);
        builder.Property(m => m.Country).HasMaxLength(2);
        builder.Property(m => m.AboutMe).HasMaxLength(MemberLimits.AboutMeLength);
        builder.Property(m => m.Work).HasMaxLength(MemberLimits.WorkLength);
        builder.Property(m => m.Languages).HasMaxLength(MemberLimits.LanguagesLength);
        builder.Property(m => m.SuspendedReason).HasMaxLength(MemberLimits.SuspendedReasonLength);
        // The list and Discover in a small country.
        builder.HasIndex(m => new { m.Country, m.Gender, m.BirthDate });
        // The two orders. The id decides between equal times, so that no member is on two pages. The other columns are what the list and Discover
        // filter by: a late page passes thousands of members, and so the database does not have to read the whole row of each.
        builder.HasIndex(m => new { m.LastActiveAt, m.Id, m.Gender, m.Country, m.BirthDate, m.State, m.LookingFor, m.MainPhotoId },
            "IX_Members_ByLastActiveAt");
        builder.HasIndex(m => new { m.CreatedAt, m.Id, m.Gender, m.Country, m.BirthDate, m.State, m.LookingFor }, "IX_Members_ByCreatedAt");
    }
}
