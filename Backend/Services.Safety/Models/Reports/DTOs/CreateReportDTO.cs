using System.ComponentModel.DataAnnotations;
using LetsDate.Common.Models;
using LetsDate.Services.Safety.Settings;

namespace LetsDate.Services.Safety.Models.Reports.DTOs;

/// <summary>Tells the moderators about something. Exactly one of the three ids is set, the one that fits <c>kind</c>.</summary>
public class CreateReportDTO : IValidatableObject
{
    public required ReportKind Kind { get; init; }

    public Guid? MemberId { get; init; }

    public Guid? PhotoId { get; init; }

    public Guid? MessageId { get; init; }

    public required ReportReason Reason { get; init; }

    /// <summary>What a moderator should know. May be left out.</summary>
    [StringLength(ReportLimits.TextLength), PlainText]
    public string? Text { get; init; }

    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        if ((MemberId != null) != (Kind == ReportKind.Member) || (PhotoId != null) != (Kind == ReportKind.Photo)
            || (MessageId != null) != (Kind == ReportKind.Message))
            yield return new("A report names one thing, by the id that fits its kind.", [nameof(MemberId), nameof(PhotoId), nameof(MessageId)]);
    }
}
