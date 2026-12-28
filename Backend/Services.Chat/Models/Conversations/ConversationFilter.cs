namespace LetsDate.Services.Chat.Models.Conversations;

/// <summary>Which conversations a list has.</summary>
public enum ConversationFilter
{
    /// <summary>Those in which the other member has written.</summary>
    Inbox,

    /// <summary>Those with messages that the reader has not read.</summary>
    Unread,

    /// <summary>Those in which the reader has written.</summary>
    Outbox
}
