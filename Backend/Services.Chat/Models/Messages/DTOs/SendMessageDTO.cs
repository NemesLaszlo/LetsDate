using System.ComponentModel.DataAnnotations;
using LetsDate.Common.Models;
using LetsDate.Services.Chat.Settings;

namespace LetsDate.Services.Chat.Models.Messages.DTOs;

/// <summary>A text to send.</summary>
public class SendMessageDTO
{
    /// <summary>
    /// A new id for each message, and the same one when it is sent again. So a message that arrived without the page hearing of it is not there
    /// twice.
    /// </summary>
    public required Guid ClientMessageId { get; init; }

    [Required, StringLength(ChatLimits.MessageLength), PlainText]
    public required string Text { get; init; }
}
