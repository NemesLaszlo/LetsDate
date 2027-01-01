using LetsDate.Services.Chat.Models.Conversations.DTOs;
using LetsDate.Services.Chat.Models.Messages.DTOs;

namespace LetsDate.Services.Chat.Models.Live.DTOs;

/// <summary>The state of the chat. It takes the place of what the page counted itself.</summary>
public class SyncDTO
{
    /// <summary>Who is signed in. When it is not who it was before, the page drops what it holds and loads again.</summary>
    public required Guid MemberId { get; init; }

    /// <summary>The unread messages of all conversations.</summary>
    public required int TotalUnread { get; init; }

    /// <summary>The 30 conversations with the newest messages.</summary>
    public required IReadOnlyList<ConversationDTO> Conversations { get; init; }

    /// <summary>What is new in the open conversation. Null when the page named none, or one that the reader does not have.</summary>
    public required MessagesPageDTO? Open { get; init; }
}
