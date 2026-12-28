using LetsDate.Common.Settings;

namespace LetsDate.Services.App.Models.DTOs;

/// <summary>How the chat works here.</summary>
public class ChatInfoDTO
{
    /// <summary>
    /// The ways that the server allows, in the order to try them. With <c>WebSockets</c> alone the page skips the negotiation, and several
    /// servers need no sticky sessions.
    /// </summary>
    public required IReadOnlyList<ChatTransport> Transports { get; init; }

    public required ChatPartners WhoMayWrite { get; init; }
}
