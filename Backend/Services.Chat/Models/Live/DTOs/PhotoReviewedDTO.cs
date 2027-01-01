using LetsDate.Services.Members.Models.Photos;

namespace LetsDate.Services.Chat.Models.Live.DTOs;

/// <summary>What a moderator decided about a photo of the reader.</summary>
public class PhotoReviewedDTO
{
    public required Guid PhotoId { get; init; }

    public required PhotoState State { get; init; }
}
