namespace LetsDate.Services.Members.Models.Photos.DTOs;

/// <summary>An approved photo of another member. The pictures are at <c>/api/photos/{id}/{size}</c>.</summary>
public class MemberPhotoDTO
{
    public required Guid Id { get; init; }

    /// <summary>The side of the square in pixels.</summary>
    public required int Size { get; init; }
}
