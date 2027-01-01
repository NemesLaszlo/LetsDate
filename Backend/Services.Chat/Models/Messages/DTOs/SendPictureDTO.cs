using System.ComponentModel.DataAnnotations;
using LetsDate.Common.Models;
using LetsDate.Services.Chat.Settings;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc.ModelBinding;

namespace LetsDate.Services.Chat.Models.Messages.DTOs;

/// <summary>A picture to send.</summary>
public class SendPictureDTO
{
    /// <summary>A new id for each message, and the same one when it is sent again.</summary>
    [BindRequired]
    public required Guid ClientMessageId { get; init; }

    /// <summary>A JPEG, PNG or WebP picture.</summary>
    public required IFormFile File { get; init; }

    /// <summary>What is written below it. May be left out.</summary>
    [StringLength(ChatLimits.MessageLength), PlainText]
    public string? Text { get; init; }
}
