using System.ComponentModel.DataAnnotations;
using LetsDate.Common.Models;
using LetsDate.Common.Settings;

namespace LetsDate.Services.Members.Models.Members.DTOs;

/// <summary>What members change about themselves. The date of birth and the gender stay, and the email address belongs to the account.</summary>
public class UpdateMemberDTO
{
    /// <summary>
    /// The <c>revision</c> of the profile that the page has. After a moderator cleared the texts, an older one answers <c>ProfileChanged</c>:
    /// the page would bring them back.
    /// </summary>
    public required long Revision { get; init; }

    /// <summary>The name that others see.</summary>
    [Required, StringLength(MemberLimits.NameLength), PlainText(OneLine = true)]
    public required string KnownAs { get; init; }

    [Required, StringLength(MemberLimits.CityLength), PlainText(OneLine = true)]
    public required string City { get; init; }

    public required Country Country { get; init; }

    /// <summary>Plain text. Empty takes it away.</summary>
    [Required(AllowEmptyStrings = true), StringLength(MemberLimits.AboutMeLength), PlainText]
    public required string AboutMe { get; init; }

    [Required]
    public required MemberFactsDTO Facts { get; init; }
}
