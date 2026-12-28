using LetsDate.Services.Members.Models.Profile.DTOs;

namespace LetsDate.Services.Members.Models.Members.DTOs;

/// <summary>What a member says about themselves, the same for other members and for moderators.</summary>
public abstract class MemberProfileDTO
{
    public required Guid Id { get; init; }

    /// <summary>The name to show.</summary>
    public required string KnownAs { get; init; }

    public required int Age { get; init; }

    public required Gender Gender { get; init; }

    /// <summary>The town. Empty after a moderator cleared the texts.</summary>
    public required string City { get; init; }

    public required Country Country { get; init; }

    /// <summary>Null when the member has no approved photo. The page then shows a gray placeholder.</summary>
    public required Guid? MainPhotoId { get; init; }

    /// <summary>Plain text with line breaks, perhaps empty.</summary>
    public required string AboutMe { get; init; }

    public required MemberFactsDTO Facts { get; init; }

    /// <summary>In the member's order.</summary>
    public required IReadOnlyList<MemberAnswerDTO> Answers { get; init; }

    /// <summary>The names of the interests, in the order of the alphabet.</summary>
    public required IReadOnlyList<string> Interests { get; init; }

    public required DateTime CreatedAt { get; init; }
}
