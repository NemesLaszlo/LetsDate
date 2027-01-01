namespace LetsDate.Services.Chat.Models.Live.DTOs;

/// <summary>Whether a member is there.</summary>
public class PresenceDTO
{
    public required Guid MemberId { get; init; }

    /// <summary>Null: the server does not know, because the cache is away. The page then shows only the time.</summary>
    public required bool? Online { get; init; }

    public required DateTime LastActiveAt { get; init; }
}
