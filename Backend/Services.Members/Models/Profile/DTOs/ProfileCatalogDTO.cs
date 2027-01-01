namespace LetsDate.Services.Members.Models.Profile.DTOs;

/// <summary>What members can choose from. Everything here is switched on.</summary>
public class ProfileCatalogDTO
{
    /// <summary>In the order in which they were added.</summary>
    public required IReadOnlyList<QuestionDTO> Questions { get; init; }

    /// <summary>In the order of the alphabet.</summary>
    public required IReadOnlyList<InterestDTO> Interests { get; init; }

    public required IReadOnlyList<ProfilePartDTO> Parts { get; init; }
}
