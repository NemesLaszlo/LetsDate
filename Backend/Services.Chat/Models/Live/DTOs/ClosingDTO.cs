namespace LetsDate.Services.Chat.Models.Live.DTOs;

/// <summary>Why the server ends the connection.</summary>
public class ClosingDTO
{
    public required ClosingReason Reason { get; init; }
}
