using System.ComponentModel.DataAnnotations;
using LetsDate.Services.Members.Settings;

namespace LetsDate.Services.Members.Models.Profile.DTOs;

/// <summary>All interests of the member. They take the place of those before.</summary>
public class SetInterestsDTO
{
    /// <summary>Up to 5 ids of interests that can be chosen, or that the member has already.</summary>
    [Required, MaxLength(ProfileLimits.MaxInterests)]
    public required IReadOnlyList<Guid> InterestIds { get; init; }
}
