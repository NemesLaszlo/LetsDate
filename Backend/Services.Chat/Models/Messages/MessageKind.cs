namespace LetsDate.Services.Chat.Models.Messages;

/// <summary>What a message is. The names are stored, so an old one keeps its name for good.</summary>
public enum MessageKind
{
    Text,

    /// <summary>A picture, perhaps with a text below it.</summary>
    Picture
}
