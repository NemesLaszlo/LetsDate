namespace LetsDate.Services.Chat.Models.Messages.DTOs;

/// <summary>The size of a picture in pixels, so that a page keeps its place while it loads.</summary>
public class MessagePictureDTO
{
    public required int Width { get; init; }

    public required int Height { get; init; }
}
