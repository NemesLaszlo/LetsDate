namespace LetsDate.Services.Members.Models.Likes.DTOs;

/// <summary>Whom to like, or whose like to take back.</summary>
/// <remarks>In the body and not in the address: addresses are kept in logs, and nobody should read there who likes whom.</remarks>
public class LikeMemberDTO
{
    public required Guid MemberId { get; init; }
}
