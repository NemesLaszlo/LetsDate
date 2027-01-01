namespace LetsDate.Services.Chat.Models.Live.DTOs;

/// <summary>The members whom a page watches from now on.</summary>
public class PresenceListDTO
{
    /// <summary>Those that the reader can see. The others are left out.</summary>
    public required IReadOnlyList<PresenceDTO> Members { get; init; }
}
