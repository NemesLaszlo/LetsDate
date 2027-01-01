using System.ComponentModel.DataAnnotations;
using LetsDate.Common.Models;
using LetsDate.Common.Settings;

namespace LetsDate.Services.Safety.Models.Moderation.DTOs;

/// <summary>Whether a member is suspended from now on.</summary>
public class SuspendMemberDTO : IValidatableObject
{
    public required bool Suspended { get; init; }

    /// <summary>The member reads it. Needed to suspend.</summary>
    [StringLength(MemberLimits.SuspendedReasonLength), PlainText]
    public string? Reason { get; init; }

    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        if (Suspended && string.IsNullOrWhiteSpace(Reason))
            yield return new("Write a reason, which the member will read.", [nameof(Reason)]);
    }
}
