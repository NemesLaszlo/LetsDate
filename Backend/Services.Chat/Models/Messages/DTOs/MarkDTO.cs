namespace LetsDate.Services.Chat.Models.Messages.DTOs;

/// <summary>Up to where messages were delivered or read. A mark only goes up: a smaller number changes nothing.</summary>
public class MarkDTO
{
    public required long UpToSeq { get; init; }
}
