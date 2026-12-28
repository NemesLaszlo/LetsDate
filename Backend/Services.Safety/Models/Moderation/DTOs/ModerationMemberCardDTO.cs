using LetsDate.Services.Members.Models.Members;

namespace LetsDate.Services.Safety.Models.Moderation.DTOs;

/// <summary>A member as the lists of the moderators show them.</summary>
public class ModerationMemberCardDTO
{
    public required Guid Id { get; init; }

    /// <summary>The name with which the person signs in.</summary>
    public required string UserName { get; init; }

    /// <summary>The name that members see.</summary>
    public required string KnownAs { get; init; }

    public required MemberState State { get; init; }
}
