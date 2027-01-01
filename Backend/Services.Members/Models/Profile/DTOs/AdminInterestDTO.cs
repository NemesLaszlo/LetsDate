namespace LetsDate.Services.Members.Models.Profile.DTOs;

/// <summary>An interest as those see it who edit the interests.</summary>
public class AdminInterestDTO : InterestDTO
{
    /// <summary>Whether members can choose it. Profiles that have it already keep it.</summary>
    public required bool Enabled { get; init; }
}
