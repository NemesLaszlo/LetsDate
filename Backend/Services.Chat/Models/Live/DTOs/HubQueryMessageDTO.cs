using LetsDate.Services.Chat.Models.Messages.DTOs;

namespace LetsDate.Services.Chat.Models.Live.DTOs;

/// <summary>Which messages to read over the hub.</summary>
public class HubQueryMessageDTO : QueryMessageDTO
{
    public required Guid ConversationId { get; init; }
}
