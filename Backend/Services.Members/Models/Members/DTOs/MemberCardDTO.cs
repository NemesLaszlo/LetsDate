namespace LetsDate.Services.Members.Models.Members.DTOs;

/// <summary>A member as lists show them.</summary>
/// <remarks>The user name is in no answer to another member: it is half of a login.</remarks>
public class MemberCardDTO
{
    public required Guid Id { get; init; }

    /// <summary>The name to show.</summary>
    public required string KnownAs { get; init; }

    public required int Age { get; init; }

    /// <summary>The town. Empty after a moderator cleared the texts.</summary>
    public required string City { get; init; }

    public required Country Country { get; init; }

    /// <summary>Null when the member has no approved photo. The page then shows a gray placeholder.</summary>
    public required Guid? MainPhotoId { get; init; }

    public required DateTime LastActiveAt { get; init; }

    /// <summary>Whether the reader likes this member.</summary>
    public required bool LikedByMe { get; init; }
}
