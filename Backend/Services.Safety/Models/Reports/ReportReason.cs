namespace LetsDate.Services.Safety.Models.Reports;

/// <summary>Why somebody reports something. The names are stored, so an old one keeps its name for good.</summary>
public enum ReportReason
{
    Spam,
    Harassment,
    FakeProfile,
    Inappropriate,
    Underage,
    Other
}
