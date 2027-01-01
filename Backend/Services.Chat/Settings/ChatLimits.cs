namespace LetsDate.Services.Chat.Settings;

/// <summary>The fixed limits of the chat.</summary>
public static class ChatLimits
{
    public const int MessageLength = 2000;

    /// <summary>How many messages one answer holds when the caller does not say.</summary>
    public const int DefaultMessageCount = 50;

    public const int MaxMessageCount = 100;

    /// <summary>How many members one connection can watch, to see who is online.</summary>
    public const int MaxWatched = 100;
}
