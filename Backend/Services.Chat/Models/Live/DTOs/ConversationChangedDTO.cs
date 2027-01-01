namespace LetsDate.Services.Chat.Models.Live.DTOs;

/// <summary>A conversation that has to be read again.</summary>
public class ConversationChangedDTO
{
    public required Guid ConversationId { get; init; }
}
