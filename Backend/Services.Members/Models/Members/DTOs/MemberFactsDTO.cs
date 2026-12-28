using System.ComponentModel.DataAnnotations;
using LetsDate.Common.Models;
using LetsDate.Common.Settings;

namespace LetsDate.Services.Members.Models.Members.DTOs;

/// <summary>
/// The optional parts of a profile. Null: the member did not fill it in, or an administrator switched the part off. In a change, null takes the
/// value away, and a part that is off is ignored.
/// </summary>
public class MemberFactsDTO
{
    [Range(MemberLimits.MinHeightCm, MemberLimits.MaxHeightCm)]
    public int? HeightCm { get; init; }

    /// <summary>What the person does for a living, in their own words.</summary>
    [StringLength(MemberLimits.WorkLength), PlainText(OneLine = true)]
    public string? Work { get; init; }

    public Education? Education { get; init; }

    public LookingFor? LookingFor { get; init; }

    public Habit? Drinking { get; init; }

    public Habit? Smoking { get; init; }

    public Children? Children { get; init; }

    public Pets? Pets { get; init; }

    /// <summary>In the member's order.</summary>
    [MaxLength(MemberLimits.MaxLanguages)]
    public IReadOnlyList<Language>? Languages { get; init; }
}
