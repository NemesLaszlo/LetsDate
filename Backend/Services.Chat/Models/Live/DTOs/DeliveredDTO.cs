namespace LetsDate.Services.Chat.Models.Live.DTOs;

/// <summary>A browser of a member has all messages up to a number.</summary>
public class DeliveredDTO
{
    public required Guid ConversationId { get; init; }

    /// <summary>Whose browser.</summary>
    public required Guid MemberId { get; init; }

    public required long Seq { get; init; }
}
