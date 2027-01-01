namespace LetsDate.Services.Chat.Settings;

/// <summary>
/// The ways of the chat, one switch for each. Switches and not a list, because an environment variable can add to a list but not make it
/// shorter.
/// </summary>
public class ChatTransportSettings
{
    /// <summary>Default: true.</summary>
    public bool WebSockets { get; set; } = true;

    /// <summary>Default: true.</summary>
    public bool ServerSentEvents { get; set; } = true;

    /// <summary>Default: true.</summary>
    public bool LongPolling { get; set; } = true;

    /// <summary>Those that are on, in the order in which a browser tries them.</summary>
    public IReadOnlyList<ChatTransport> GetEnabled()
    {
        var enabled = new List<ChatTransport>();
        if (WebSockets)
            enabled.Add(ChatTransport.WebSockets);
        if (ServerSentEvents)
            enabled.Add(ChatTransport.ServerSentEvents);
        if (LongPolling)
            enabled.Add(ChatTransport.LongPolling);
        return enabled;
    }
}
