using System.ComponentModel.DataAnnotations;
using LetsDate.Common.Models;
using LetsDate.Common.Settings;

namespace LetsDate.Services.Safety.Models.Reports.DTOs;

/// <summary>What a moderator decided. The decision is also carried out.</summary>
public class CloseReportDTO : IValidatableObject
{
    /// <summary><c>Dismissed</c>, <c>PhotoRemoved</c>, <c>TextsCleared</c> or <c>MemberSuspended</c>.</summary>
    [AllowedValues(ReportResolution.Dismissed, ReportResolution.PhotoRemoved, ReportResolution.TextsCleared, ReportResolution.MemberSuspended,
        ErrorMessage = "A report is closed as Dismissed, PhotoRemoved, TextsCleared or MemberSuspended.")]
    public required ReportResolution Resolution { get; init; }

    /// <summary>The reported member reads it. Needed for <c>PhotoRemoved</c> and <c>MemberSuspended</c>, and ignored for the others.</summary>
    [StringLength(MemberLimits.SuspendedReasonLength), PlainText]
    public string? Reason { get; init; }

    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        if (Resolution is ReportResolution.PhotoRemoved or ReportResolution.MemberSuspended && string.IsNullOrWhiteSpace(Reason))
            yield return new("Write a reason, which the member will read.", [nameof(Reason)]);
    }
}
