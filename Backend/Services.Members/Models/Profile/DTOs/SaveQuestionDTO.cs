using System.ComponentModel.DataAnnotations;
using LetsDate.Common.Models;
using LetsDate.Services.Members.Settings;

namespace LetsDate.Services.Members.Models.Profile.DTOs;

/// <summary>A new or a changed question. Answers that are there already keep the old text.</summary>
public class SaveQuestionDTO
{
    [Required, StringLength(ProfileLimits.QuestionLength), PlainText(OneLine = true)]
    public required string Text { get; init; }

    /// <summary>Whether members can choose it.</summary>
    public required bool Enabled { get; init; }
}
