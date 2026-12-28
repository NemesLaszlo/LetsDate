using LetsDate.Services.Members.Models.Photos.DTOs;

namespace LetsDate.Services.Members.Models.Members.DTOs;

/// <summary>The profile of a member. It has everything that a card has.</summary>
public class MemberDTO : MemberProfileDTO
{
    /// <summary>The approved ones, in the member's order. The first one is the main photo.</summary>
    public required IReadOnlyList<MemberPhotoDTO> Photos { get; init; }

    public required DateTime LastActiveAt { get; init; }

    /// <summary>Whether the reader likes this member.</summary>
    public required bool LikedByMe { get; init; }

    /// <summary>Whether this member likes the reader.</summary>
    public required bool LikesMe { get; init; }
}
