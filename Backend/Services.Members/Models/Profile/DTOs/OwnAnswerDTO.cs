namespace LetsDate.Services.Members.Models.Profile.DTOs;

/// <summary>One of one's own answers.</summary>
public class OwnAnswerDTO : MemberAnswerDTO
{
    /// <summary>Send it back to keep the answer, also when the question can no longer be chosen.</summary>
    public required Guid QuestionId { get; init; }
}
