namespace LetsDate.Services.Chat.Models.Conversations;

/// <summary>Whether the reader can write in a conversation.</summary>
public enum ConversationWriting
{
    Open,

    /// <summary>First the two have to like each other: <c>ChatSettings:WhoMayWrite</c> is <c>MutualLikes</c>.</summary>
    NeedsMatch,

    /// <summary>The reader has blocked the other member, and can take it back.</summary>
    BlockedByMe,

    /// <summary>The other member is out of reach. Why is not said: a block must not be told apart from a suspension.</summary>
    Closed
}
