namespace LetsDate.Services.Members.Models.Photos.DTOs;

/// <summary>A photo as its owner and moderators see it.</summary>
public class PhotoDTO
{
    public required Guid Id { get; init; }

    public required PhotoState State { get; init; }

    /// <summary>The place in the order of the member, the smallest first. Numbers can be missing.</summary>
    public required int Position { get; init; }

    /// <summary>The side of the square in pixels.</summary>
    public required int Size { get; init; }

    public required DateTime CreatedAt { get; init; }

    /// <summary>What the moderator wrote. Null unless the photo was rejected, and then its pictures are gone.</summary>
    public required string? RejectReason { get; init; }
}
