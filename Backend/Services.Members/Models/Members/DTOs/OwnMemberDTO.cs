using LetsDate.Services.Members.Models.Photos.DTOs;
using LetsDate.Services.Members.Models.Profile.DTOs;

namespace LetsDate.Services.Members.Models.Members.DTOs;

/// <summary>One's own profile, with what nobody else sees and what the page needs to change it.</summary>
public class OwnMemberDTO
{
    public required Guid Id { get; init; }

    /// <summary>Send it back with a change of the profile or of the answers, so that the server knows which state the page shows.</summary>
    public required long Revision { get; init; }

    /// <summary>The name that others see. <c>Member</c> after a moderator cleared the texts.</summary>
    public required string KnownAs { get; init; }

    /// <summary>It never changes, like the gender.</summary>
    public required DateOnly BirthDate { get; init; }

    public required int Age { get; init; }

    public required Gender Gender { get; init; }

    /// <summary>The town. Empty after a moderator cleared the texts: the page then asks for it.</summary>
    public required string City { get; init; }

    public required Country Country { get; init; }

    /// <summary>The first approved photo. Without one, the member is not on Discover.</summary>
    public required Guid? MainPhotoId { get; init; }

    /// <summary>Plain text with line breaks, perhaps empty.</summary>
    public required string AboutMe { get; init; }

    public required MemberFactsDTO Facts { get; init; }

    /// <summary>In one's own order.</summary>
    public required IReadOnlyList<OwnAnswerDTO> Answers { get; init; }

    /// <summary>In the order of the alphabet.</summary>
    public required IReadOnlyList<InterestDTO> Interests { get; init; }

    /// <summary>All of them in every state, in one's own order.</summary>
    public required IReadOnlyList<PhotoDTO> Photos { get; init; }

    public required MemberState State { get; init; }

    /// <summary>What the moderator wrote. Null while the member is active.</summary>
    public required string? SuspendedReason { get; init; }

    public required DateTime CreatedAt { get; init; }

    public required DateTime LastActiveAt { get; init; }
}
