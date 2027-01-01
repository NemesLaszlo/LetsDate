using Microsoft.AspNetCore.Http;

namespace LetsDate.Services.Members.Models.Photos.DTOs;

/// <summary>A new photo.</summary>
public class UploadPhotoDTO
{
    /// <summary>A square JPEG, PNG or WebP picture. The page cuts it before.</summary>
    public required IFormFile File { get; init; }
}
