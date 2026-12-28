using LetsDate.Services.Chat.Models.Live.DTOs;
using LetsDate.Services.Chat.Models.Messages.DTOs;

namespace LetsDate.Services.Chat.Hubs;

/// <summary>
/// What the server sends to the browsers. The names of the methods are the names of the messages. Each can get lost: the database is right, and a
/// page that misses something finds it with <c>Sync</c>.
/// </summary>
public interface IChatClient
{
    /// <summary>The first message to a new connection.</summary>
    Task Connected(ConnectedDTO connection);

    /// <summary>To all pages of both members, also to the one that sent it.</summary>
    Task Message(MessageDTO message);

    /// <summary>A browser of a member has the messages. To both members, or only to the member's own pages while the conversation is closed.</summary>
    Task Delivered(DeliveredDTO mark);

    /// <summary>A member has read the messages. To the same pages as <see cref="Delivered"/>.</summary>
    Task Read(ReadDTO mark);

    /// <summary>The other member is typing.</summary>
    Task Typing(MemberTypingDTO typing);

    /// <summary>The reader deleted a message on another page. The other member is not told.</summary>
    Task MessageRemoved(MessageRemovedDTO message);

    /// <summary>The reader blocked the other member, or took it back. The page reads the conversation again.</summary>
    Task ConversationChanged(ConversationChangedDTO conversation);

    /// <summary>A member whom the page watches came or went.</summary>
    Task Presence(PresenceDTO presence);

    /// <summary>Somebody whom the reader likes now likes them too.</summary>
    Task Matched(MatchedDTO match);

    /// <summary>A moderator decided about a photo of the reader.</summary>
    Task PhotoReviewed(PhotoReviewedDTO photo);

    /// <summary>The server ends the connection for good. The page must not connect again.</summary>
    Task Closing(ClosingDTO closing);
}
