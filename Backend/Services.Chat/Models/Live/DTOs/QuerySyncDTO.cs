namespace LetsDate.Services.Chat.Models.Live.DTOs;

/// <summary>What the page holds already.</summary>
public class QuerySyncDTO
{
    /// <summary>The open conversation, if there is one.</summary>
    public Guid? ConversationId { get; set; }

    /// <summary>Up to which number the page has everything of it: the last <c>upToSeq</c>. Without it, the newest messages come.</summary>
    public long? AfterSeq { get; set; }
}
