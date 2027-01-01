namespace LetsDate.Services.Safety.Models.Reports.DTOs;

/// <summary>The answer to somebody who reported something. What becomes of it is for the moderators only.</summary>
public class ReportIdDTO
{
    public required Guid Id { get; init; }
}
