namespace LetsDate.Services.Chat.Models.Messages.DTOs;

/// <summary>Where the mark for "read" is now, and what is still unread.</summary>
public class ReadMarkDTO
{
    public required long ReadSeq { get; init; }

    /// <summary>In this conversation.</summary>
    public required int Unread { get; init; }

    /// <summary>In all conversations.</summary>
    public required int TotalUnread { get; init; }
}
