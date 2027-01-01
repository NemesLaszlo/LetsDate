namespace LetsDate.Services.Safety.Models.Reports.DTOs;

/// <summary>A message in the copy of a report.</summary>
public class ReportedMessageDTO
{
    /// <summary>The reporter or the reported member.</summary>
    public required Guid SenderId { get; init; }

    public required string Text { get; init; }

    public required bool HasPicture { get; init; }

    public required DateTime CreatedAt { get; init; }
}
