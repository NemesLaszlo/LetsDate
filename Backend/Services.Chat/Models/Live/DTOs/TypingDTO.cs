namespace LetsDate.Services.Chat.Models.Live.DTOs;

/// <summary>Where the member is typing.</summary>
public class TypingDTO
{
    public required Guid ConversationId { get; init; }
}
