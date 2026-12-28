namespace LetsDate.Services.Chat.Models.Live.DTOs;

/// <summary>Who is typing where.</summary>
public class MemberTypingDTO
{
    public required Guid ConversationId { get; init; }

    public required Guid MemberId { get; init; }
}
