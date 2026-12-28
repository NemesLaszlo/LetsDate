using LetsDate.Services.Chat.Models.Messages.DTOs;

namespace LetsDate.Services.Chat.Models.Live.DTOs;

/// <summary>A mark that is set over the hub.</summary>
public class HubMarkDTO : MarkDTO
{
    public required Guid ConversationId { get; init; }
}
