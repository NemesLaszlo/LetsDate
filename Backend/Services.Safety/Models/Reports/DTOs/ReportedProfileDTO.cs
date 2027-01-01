using LetsDate.Services.Members.Models.Profile.DTOs;

namespace LetsDate.Services.Safety.Models.Reports.DTOs;

/// <summary>What a member had written about themselves when somebody reported them.</summary>
public class ReportedProfileDTO
{
    public required string KnownAs { get; init; }

    public required string City { get; init; }

    public required string AboutMe { get; init; }

    public required string? Work { get; init; }

    public required IReadOnlyList<MemberAnswerDTO> Answers { get; init; }
}
