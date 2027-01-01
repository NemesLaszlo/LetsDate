namespace LetsDate.Services.Members.Models.Profile.DTOs;

/// <summary>A question as those see it who edit the questions.</summary>
public class AdminQuestionDTO : QuestionDTO
{
    /// <summary>Whether members can choose it. Answers that are there already stay.</summary>
    public required bool Enabled { get; init; }
}
