namespace LetsDate.Services.Chat.Models.Conversations.DTOs;

/// <summary>With whom to have a conversation.</summary>
public class OpenConversationDTO
{
    public required Guid MemberId { get; init; }
}
