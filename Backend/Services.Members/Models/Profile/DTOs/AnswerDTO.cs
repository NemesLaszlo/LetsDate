using System.ComponentModel.DataAnnotations;
using LetsDate.Common.Models;
using LetsDate.Services.Members.Settings;

namespace LetsDate.Services.Members.Models.Profile.DTOs;

/// <summary>An answer to store.</summary>
public class AnswerDTO
{
    /// <summary>A question that can be chosen, or one that the member has answered already.</summary>
    public required Guid QuestionId { get; init; }

    [Required, StringLength(ProfileLimits.AnswerLength), PlainText(OneLine = true)]
    public required string Answer { get; init; }
}
