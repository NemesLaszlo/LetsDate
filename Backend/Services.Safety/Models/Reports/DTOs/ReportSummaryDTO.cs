using LetsDate.Services.Safety.Models.Moderation.DTOs;

namespace LetsDate.Services.Safety.Models.Reports.DTOs;

/// <summary>A report as the list shows it.</summary>
public class ReportSummaryDTO
{
    public required Guid Id { get; init; }

    public required ReportKind Kind { get; init; }

    public required ReportReason Reason { get; init; }

    public required ReportState State { get; init; }

    /// <summary>The member whom it concerns. Null when the account was deleted.</summary>
    public required ModerationMemberCardDTO? ReportedMember { get; init; }

    public required DateTime CreatedAt { get; init; }
}
