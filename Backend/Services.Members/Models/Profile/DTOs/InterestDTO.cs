namespace LetsDate.Services.Members.Models.Profile.DTOs;

/// <summary>An interest that members can have.</summary>
public class InterestDTO
{
    public required Guid Id { get; init; }

    public required string Name { get; init; }
}
