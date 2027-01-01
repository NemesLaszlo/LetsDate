namespace LetsDate.Services.Chat.Models.Live.DTOs;

/// <summary>A message that the reader has deleted for themselves.</summary>
public class MessageRemovedDTO
{
    public required Guid ConversationId { get; init; }

    public required Guid MessageId { get; init; }
}
