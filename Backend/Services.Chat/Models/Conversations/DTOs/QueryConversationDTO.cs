using LetsDate.Common.Models.DTOs;

namespace LetsDate.Services.Chat.Models.Conversations.DTOs;

/// <summary>Which page of which conversations. The one with the newest message comes first.</summary>
public class QueryConversationDTO : QueryPageDTO
{
    /// <summary>Default: <c>Inbox</c>.</summary>
    public ConversationFilter Filter { get; set; }
}
