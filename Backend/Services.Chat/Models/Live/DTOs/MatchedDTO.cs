namespace LetsDate.Services.Chat.Models.Live.DTOs;

/// <summary>Somebody who likes the reader and whom the reader likes.</summary>
public class MatchedDTO
{
    public required Guid MemberId { get; init; }

    public required string KnownAs { get; init; }
}
