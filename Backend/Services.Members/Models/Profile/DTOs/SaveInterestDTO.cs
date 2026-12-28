using System.ComponentModel.DataAnnotations;
using LetsDate.Common.Models;
using LetsDate.Services.Members.Settings;

namespace LetsDate.Services.Members.Models.Profile.DTOs;

/// <summary>A new or a changed interest. A new name shows on every profile that has the interest.</summary>
public class SaveInterestDTO
{
    [Required, StringLength(ProfileLimits.InterestLength), PlainText(OneLine = true)]
    public required string Name { get; init; }

    /// <summary>Whether members can choose it.</summary>
    public required bool Enabled { get; init; }
}
