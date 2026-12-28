namespace LetsDate.Services.Members.Models.Profile.DTOs;

/// <summary>A question that members can answer.</summary>
public class QuestionDTO
{
    public required Guid Id { get; init; }

    public required string Text { get; init; }
}
