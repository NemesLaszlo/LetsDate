using LetsDate.Services.Chat.Models.Messages.DTOs;

namespace LetsDate.Services.Chat.Models.Live.DTOs;

/// <summary>A text to send over the hub.</summary>
public class HubSendMessageDTO : SendMessageDTO
{
    public required Guid ConversationId { get; init; }
}
