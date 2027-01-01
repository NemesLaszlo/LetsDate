using System.ComponentModel.DataAnnotations;
using LetsDate.Common.Models;
using LetsDate.Common.Settings;

namespace LetsDate.Services.Members.Models.Members.DTOs;

/// <summary>What the registration asks for. The date of birth and the gender cannot be changed later.</summary>
public class CreateMemberDTO
{
    /// <summary>The name that others see.</summary>
    [Required, StringLength(MemberLimits.NameLength), PlainText(OneLine = true)]
    public required string KnownAs { get; init; }

    public required DateOnly BirthDate { get; init; }

    public required Gender Gender { get; init; }

    [Required, StringLength(MemberLimits.CityLength), PlainText(OneLine = true)]
    public required string City { get; init; }

    public required Country Country { get; init; }
}
