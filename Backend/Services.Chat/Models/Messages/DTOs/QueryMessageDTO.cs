using System.ComponentModel.DataAnnotations;
using LetsDate.Services.Chat.Settings;

namespace LetsDate.Services.Chat.Models.Messages.DTOs;

/// <summary>Which messages of a conversation. With neither of the two numbers, the newest come.</summary>
public class QueryMessageDTO : IValidatableObject
{
    /// <summary>Those after this number, to catch up.</summary>
    public long? AfterSeq { get; set; }

    /// <summary>Those before this number, to read what is older.</summary>
    public long? BeforeSeq { get; set; }

    /// <summary>How many, from 1 to 100. Default: 50.</summary>
    [Range(1, ChatLimits.MaxMessageCount)]
    public int Limit { get; set; } = ChatLimits.DefaultMessageCount;

    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        if (AfterSeq != null && BeforeSeq != null)
            yield return new("Ask for the messages after a number or before one, not both.", [nameof(AfterSeq), nameof(BeforeSeq)]);
    }
}
