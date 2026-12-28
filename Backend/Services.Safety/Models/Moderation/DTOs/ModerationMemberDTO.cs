using LetsDate.Services.Members.Models.Members.DTOs;

namespace LetsDate.Services.Safety.Models.Moderation.DTOs;

/// <summary>A member with the numbers of the reports about them. Reports that concern the reader are not counted.</summary>
public class ModerationMemberDTO
{
    public required MemberForModeratorsDTO Member { get; init; }

    public required int OpenReports { get; init; }

    public required int ClosedReports { get; init; }
}
