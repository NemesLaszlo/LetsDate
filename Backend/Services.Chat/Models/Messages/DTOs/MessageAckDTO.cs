namespace LetsDate.Services.Chat.Models.Messages.DTOs;

/// <summary>The message is stored.</summary>
public class MessageAckDTO
{
    public required MessageDTO Message { get; init; }

    /// <summary>It was stored before, by an earlier attempt.</summary>
    public required bool Duplicate { get; init; }
}
