namespace LetsDate.Services.Members.Services.Photos;

/// <summary>Where a picture will be shown, which decides its form and its sizes.</summary>
public enum PictureUse
{
    /// <summary>A square one with three sizes.</summary>
    Profile,

    /// <summary>One of any form, with a large size and a small one.</summary>
    Chat
}
