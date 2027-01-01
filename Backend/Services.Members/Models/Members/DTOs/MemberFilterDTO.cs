using System.ComponentModel.DataAnnotations;
using LetsDate.Common.Settings;
using LetsDate.Services.Members.Settings;

namespace LetsDate.Services.Members.Models.Members.DTOs;

/// <summary>Whom the list of members and Discover show.</summary>
public abstract class MemberFilterDTO : IValidatableObject
{
    /// <summary>The country of people from everywhere.</summary>
    public const string AnyCountry = "Any";

    /// <summary>A code such as <c>HU</c>, or <c>Any</c>. Default: the reader's own country.</summary>
    [StringLength(3)]
    public string? Country { get; set; }

    /// <summary><c>Male</c>, <c>Female</c>, or both. Default: the gender that the reader does not have.</summary>
    public Gender[]? Gender { get; set; }

    [Range(MemberLimits.MinAge, MemberLimits.MaxAge)]
    public int? MinAge { get; set; }

    [Range(MemberLimits.MinAge, MemberLimits.MaxAge)]
    public int? MaxAge { get; set; }

    /// <summary>Ignored while the part is switched off.</summary>
    public LookingFor? LookingFor { get; set; }

    /// <summary>The ids of up to 5 interests. A member with any of them fits.</summary>
    [MaxLength(ProfileLimits.MaxInterests)]
    public Guid[]? Interests { get; set; }

    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        // Not with TryParse, which also takes numbers.
        if (Country != null && Country != AnyCountry && !Enum.GetNames<Country>().Contains(Country))
            yield return new($"The country has to be a code such as HU, or {AnyCountry}.", [nameof(Country)]);
        if (MinAge > MaxAge)
            yield return new("The lowest age is above the highest.", [nameof(MinAge)]);
    }
}
