using LetsDate.Services.Members.Models.Photos.DTOs;

namespace LetsDate.Services.Members.Models.Members.DTOs;

/// <summary>
/// The profile of a member as moderators see it. It does not say when the person was active or whom they like, because that is not what
/// moderators decide about.
/// </summary>
public class MemberForModeratorsDTO : MemberProfileDTO
{
    /// <summary>The name with which the person signs in.</summary>
    public required string UserName { get; init; }

    public required MemberState State { get; init; }

    /// <summary>Why the member is suspended. The person reads it too. Null while they are active.</summary>
    public required string? SuspendedReason { get; init; }

    /// <summary>All photos in every state, in the member's order. The pictures are at <c>/api/moderation/photos/{id}/{size}</c>.</summary>
    public required IReadOnlyList<PhotoDTO> Photos { get; init; }
}
