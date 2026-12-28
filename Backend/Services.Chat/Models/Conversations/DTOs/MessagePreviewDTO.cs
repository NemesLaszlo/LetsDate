using LetsDate.Services.Chat.Models.Messages;

namespace LetsDate.Services.Chat.Models.Conversations.DTOs;

/// <summary>The last message of a conversation, for the list.</summary>
public class MessagePreviewDTO
{
    public required long Seq { get; init; }

    public required Guid SenderId { get; init; }

    public required MessageKind Kind { get; init; }

    /// <summary>The first 120 characters of the text. Empty for a picture without one.</summary>
    public required string Preview { get; init; }

    public required DateTime CreatedAt { get; init; }
}
