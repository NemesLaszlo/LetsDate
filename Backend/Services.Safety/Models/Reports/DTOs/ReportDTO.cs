using LetsDate.Services.Safety.Models.Moderation.DTOs;

namespace LetsDate.Services.Safety.Models.Reports.DTOs;

/// <summary>A report with everything that a moderator needs to decide.</summary>
public class ReportDTO : ReportSummaryDTO
{
    /// <summary>What the reporter wrote, perhaps empty.</summary>
    public required string Text { get; init; }

    /// <summary>Who sent it. Null when the account was deleted.</summary>
    public required ModerationMemberCardDTO? Reporter { get; init; }

    /// <summary>How it was at the moment of the report. Null for a photo, and after the reported account was deleted.</summary>
    public required ReportSnapshotDTO? Snapshot { get; init; }

    /// <summary>The photo of a report about one. Null when it is gone. The pictures are at <c>/api/moderation/photos/{id}/{size}</c>.</summary>
    public required Guid? PhotoId { get; init; }

    /// <summary>The reported message has a picture that is still there, at <c>/api/moderation/reports/{id}/picture/{size}</c>.</summary>
    public required bool HasPicture { get; init; }

    public required ReportResolution Resolution { get; init; }

    public required DateTime? ClosedAt { get; init; }
}
