using System.ComponentModel.DataAnnotations;
using LetsDate.Common.Models;
using LetsDate.Common.Settings;

namespace LetsDate.Services.Members.Models.Photos.DTOs;

/// <summary>Why a photo is rejected.</summary>
public class RejectPhotoDTO
{
    /// <summary>The owner of the photo reads it.</summary>
    [Required, StringLength(PhotoLimits.RejectReasonLength), PlainText]
    public required string Reason { get; init; }
}
