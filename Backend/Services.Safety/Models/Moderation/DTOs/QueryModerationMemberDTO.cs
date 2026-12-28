using System.ComponentModel.DataAnnotations;
using LetsDate.Common.Models.DTOs;
using LetsDate.Common.Settings;
using LetsDate.Services.Members.Models.Members;

namespace LetsDate.Services.Safety.Models.Moderation.DTOs;

/// <summary>Which members moderators see.</summary>
public class QueryModerationMemberDTO : QueryPageDTO
{
    /// <summary>A part of the display name or of the user name.</summary>
    [StringLength(ReportLimits.SearchLength)]
    public string? Search { get; set; }

    /// <summary>Default: both.</summary>
    public MemberState? State { get; set; }
}
