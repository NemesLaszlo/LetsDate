using System.ComponentModel.DataAnnotations;
using LetsDate.Services.Chat.Settings;

namespace LetsDate.Services.Chat.Models.Live.DTOs;

/// <summary>Whom a page shows with the mark for "online".</summary>
public class WatchPresenceDTO
{
    /// <summary>Up to 100. They take the place of those before.</summary>
    [Required, MaxLength(ChatLimits.MaxWatched)]
    public required IReadOnlyList<Guid> MemberIds { get; init; }
}
