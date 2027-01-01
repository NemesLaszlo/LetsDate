namespace LetsDate.Services.Safety.Models.Moderation.DTOs;

/// <summary>What waits for the moderators. What concerns the reader is not counted.</summary>
public class ModerationSummaryDTO
{
    public required int PendingPhotos { get; init; }

    /// <summary>Null for people who only approve photos and may not see reports.</summary>
    public required int? OpenReports { get; init; }
}
