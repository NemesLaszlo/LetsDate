namespace LetsDate.Services.Chat.Settings;

/// <summary>How a browser stays connected to the chat. The names are those of SignalR.</summary>
public enum ChatTransport
{
    /// <summary>One connection for both directions. The only one that can do without sticky sessions when there are several servers.</summary>
    WebSockets,

    /// <summary>A response that never ends. The browser sends with ordinary requests.</summary>
    ServerSentEvents,

    /// <summary>One request after another, each answered when there is something new. Works through every proxy.</summary>
    LongPolling
}
