namespace LetsDate.Services.Safety.Models.Reports;

/// <summary>Whether a report waits for a moderator. The names are stored, so an old one keeps its name for good.</summary>
public enum ReportState
{
    Open,
    Closed
}
