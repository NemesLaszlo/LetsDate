namespace LetsDate.Services.Members.Services.Photos;

/// <summary>The files of a picture, all in the format WebP. None is larger than what was sent.</summary>
/// <param name="Full">The large one.</param>
/// <param name="Card">The one for cards, only of a profile photo.</param>
/// <param name="Thumb">The small one for lists.</param>
/// <param name="Width">The width of <paramref name="Full"/> in pixels.</param>
/// <param name="Height">The height of <paramref name="Full"/> in pixels.</param>
public record ProcessedPicture(byte[] Full, byte[]? Card, byte[] Thumb, int Width, int Height);
