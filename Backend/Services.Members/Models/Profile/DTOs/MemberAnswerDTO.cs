namespace LetsDate.Services.Members.Models.Profile.DTOs;

/// <summary>A question and what a member answers.</summary>
public class MemberAnswerDTO
{
    /// <summary>The question as it was when the member answered it.</summary>
    public required string Question { get; init; }

    public required string Answer { get; init; }
}
