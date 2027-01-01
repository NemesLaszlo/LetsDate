namespace LetsDate.Services.Members.Models.Photos.DTOs;

/// <summary>A photo in the list of the moderators. The pictures are at <c>/api/moderation/photos/{id}/{size}</c>.</summary>
public class ModerationPhotoDTO
{
    public required Guid Id { get; init; }

    public required Guid MemberId { get; init; }

    /// <summary>The name with which the owner signs in.</summary>
    public required string UserName { get; init; }

    /// <summary>The name that members see.</summary>
    public required string KnownAs { get; init; }

    public required PhotoState State { get; init; }

    public required string? RejectReason { get; init; }

    public required DateTime CreatedAt { get; init; }
}
