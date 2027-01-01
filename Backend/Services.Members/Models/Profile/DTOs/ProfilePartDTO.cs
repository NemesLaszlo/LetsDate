using LetsDate.Services.Members.Settings;

namespace LetsDate.Services.Members.Models.Profile.DTOs;

/// <summary>An optional part of the profile.</summary>
public class ProfilePartDTO
{
    public required ProfilePart Part { get; init; }

    /// <summary>The values to choose from. Empty for the height and the work, which people type.</summary>
    public required IReadOnlyList<string> Choices { get; init; }
}
