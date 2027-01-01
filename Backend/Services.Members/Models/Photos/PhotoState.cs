namespace LetsDate.Services.Members.Models.Photos;

/// <summary>Who may see a photo. The names are stored, so an old one keeps its name for good.</summary>
public enum PhotoState
{
    /// <summary>It waits for a moderator. Only its owner sees it.</summary>
    Pending,

    /// <summary>Everybody sees it who sees the member.</summary>
    Approved,

    /// <summary>Its files are gone. The row tells the owner why.</summary>
    Rejected
}
