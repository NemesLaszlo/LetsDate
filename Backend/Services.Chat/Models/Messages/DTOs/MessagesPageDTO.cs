namespace LetsDate.Services.Chat.Models.Messages.DTOs;

/// <summary>Some messages of a conversation.</summary>
public class MessagesPageDTO
{
    /// <summary>The oldest first, without those that the reader has deleted.</summary>
    public required IReadOnlyList<MessageDTO> Messages { get; init; }

    /// <summary>
    /// From now on the page has everything up to this number, and asks for what comes after it. Null for older messages, which say nothing
    /// about the end.
    /// </summary>
    public required long? UpToSeq { get; init; }

    /// <summary>There are more in the direction in which the page asked.</summary>
    public required bool HasMore { get; init; }
}
