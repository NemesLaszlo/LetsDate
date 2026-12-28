namespace LetsDate.Services.Chat.Models.Conversations.DTOs;

/// <summary>The other member of a conversation. The name stays also when the conversation is closed.</summary>
public class ConversationPartnerDTO
{
    public required Guid Id { get; init; }

    public required string KnownAs { get; init; }

    public required Guid? MainPhotoId { get; init; }
}
