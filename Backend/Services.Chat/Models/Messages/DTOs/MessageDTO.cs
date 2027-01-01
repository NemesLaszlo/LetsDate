namespace LetsDate.Services.Chat.Models.Messages.DTOs;

/// <summary>A message, the same for both members.</summary>
public class MessageDTO
{
    public required Guid Id { get; init; }

    public required Guid ConversationId { get; init; }

    /// <summary>Its place in the conversation. A number that is missing is a message that the reader has deleted, or one that is still on its way.</summary>
    public required long Seq { get; init; }

    public required Guid SenderId { get; init; }

    /// <summary>What the page that sent it chose. It finds its own message by it.</summary>
    public required Guid ClientMessageId { get; init; }

    public required MessageKind Kind { get; init; }

    /// <summary>Plain text, or what is written below the picture, perhaps empty.</summary>
    public required string Text { get; init; }

    /// <summary>Null for a text.</summary>
    public required MessagePictureDTO? Picture { get; init; }

    public required DateTime CreatedAt { get; init; }
}
