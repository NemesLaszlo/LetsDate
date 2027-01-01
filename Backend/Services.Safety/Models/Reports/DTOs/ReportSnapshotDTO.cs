namespace LetsDate.Services.Safety.Models.Reports.DTOs;

/// <summary>
/// The copy that a report keeps, because texts can change and messages can be deleted before a moderator looks. One of the two is there.
/// </summary>
public class ReportSnapshotDTO
{
    /// <summary>The reported message as the last one, after up to five that came before it.</summary>
    public IReadOnlyList<ReportedMessageDTO>? Messages { get; init; }

    /// <summary>The texts of the reported member.</summary>
    public ReportedProfileDTO? Profile { get; init; }
}
