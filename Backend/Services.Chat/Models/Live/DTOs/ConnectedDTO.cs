using LetsDate.Services.Chat.Settings;

namespace LetsDate.Services.Chat.Models.Live.DTOs;

/// <summary>What a page learns about its new connection.</summary>
public class ConnectedDTO
{
    /// <summary>Who is signed in. When it is not who it was before, the page drops what it holds and loads again.</summary>
    public required Guid MemberId { get; init; }

    public required ChatTransport Transport { get; init; }

    /// <summary>Six characters that are new at each start of a server. They only help to find out which server answers.</summary>
    public required string ServerId { get; init; }
}
