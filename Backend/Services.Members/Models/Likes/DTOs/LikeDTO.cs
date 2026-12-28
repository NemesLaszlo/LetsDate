namespace LetsDate.Services.Members.Models.Likes.DTOs;

/// <summary>What a like led to.</summary>
public class LikeDTO
{
    /// <summary>The other member likes the reader too.</summary>
    public required bool Mutual { get; init; }
}
