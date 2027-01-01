using System.ComponentModel.DataAnnotations;
using LetsDate.Services.Members.Settings;

namespace LetsDate.Services.Members.Models.Profile.DTOs;

/// <summary>All answers of the member. They take the place of those before.</summary>
public class SetAnswersDTO
{
    /// <summary>
    /// The <c>revision</c> of the profile that the page has. After a moderator cleared the texts, an older one answers <c>ProfileChanged</c>:
    /// the page would bring them back.
    /// </summary>
    public required long Revision { get; init; }

    /// <summary>Up to 3, in the order in which the profile shows them. Each question once.</summary>
    [Required, MaxLength(ProfileLimits.MaxAnswers)]
    public required IReadOnlyList<AnswerDTO> Answers { get; init; }
}
