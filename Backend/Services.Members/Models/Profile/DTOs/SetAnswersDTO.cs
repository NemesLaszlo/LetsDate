using System.ComponentModel.DataAnnotations;
using LetsDate.Common.Settings;

namespace LetsDate.Services.Members.Models.Profile.DTOs;

/// <summary>All answers of the member. They take the place of those before.</summary>
public class SetAnswersDTO
{
    /// <summary>Up to 3, in the order in which the profile shows them. Each question once.</summary>
    [Required, MaxLength(ProfileLimits.MaxAnswers)]
    public required IReadOnlyList<AnswerDTO> Answers { get; init; }
}
