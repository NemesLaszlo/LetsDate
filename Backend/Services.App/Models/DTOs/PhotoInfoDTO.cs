namespace LetsDate.Services.App.Models.DTOs;

/// <summary>What members can upload, so that a page can refuse a file before it is sent.</summary>
public class PhotoInfoDTO
{
    /// <summary>The size of one file, also of a picture in the chat.</summary>
    public required long MaxUploadBytes { get; init; }

    /// <summary>For one member.</summary>
    public required int MaxPhotos { get; init; }

    /// <summary>A moderator looks at each new photo before others see it.</summary>
    public required bool RequireApproval { get; init; }
}
