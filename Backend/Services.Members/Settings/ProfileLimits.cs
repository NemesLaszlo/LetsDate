namespace LetsDate.Services.Members.Settings;

/// <summary>The fixed limits of the questions, answers and interests.</summary>
public static class ProfileLimits
{
    public const int QuestionLength = 150;

    public const int AnswerLength = 150;

    public const int InterestLength = 40;

    /// <summary>How many questions a member can answer.</summary>
    public const int MaxAnswers = 3;

    /// <summary>How many interests a member can have, and a search can ask for.</summary>
    public const int MaxInterests = 5;
}
