namespace LetsDate.Services.Members.Models.Photos;

/// <summary>Which picture of a photo.</summary>
public enum PhotoSize
{
    /// <summary>96 pixels, for lists.</summary>
    Thumb,

    /// <summary>480 pixels, for cards.</summary>
    Card,

    /// <summary>1080 pixels, for the profile.</summary>
    Full
}
