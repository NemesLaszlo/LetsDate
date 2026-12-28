namespace LetsDate.Services.Chat.Models.Live.DTOs;

/// <summary>A member has read all messages up to a number.</summary>
public class ReadDTO
{
    public required Guid ConversationId { get; init; }

    /// <summary>Who has read them.</summary>
    public required Guid MemberId { get; init; }

    public required long Seq { get; init; }

    public required DateTime ReadAt { get; init; }
}
