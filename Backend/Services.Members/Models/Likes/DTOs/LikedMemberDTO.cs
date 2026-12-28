using LetsDate.Services.Members.Models.Members.DTOs;

namespace LetsDate.Services.Members.Models.Likes.DTOs;

/// <summary>A member in one of the lists of likes.</summary>
public class LikedMemberDTO : MemberCardDTO
{
    /// <summary>The two like each other.</summary>
    public required bool Mutual { get; init; }
}
