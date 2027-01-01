namespace LetsDate.Services.Chat.Models.Conversations.DTOs;

/// <summary>A conversation as the reader has it.</summary>
/// <remarks>
/// While <c>writing</c> is <c>BlockedByMe</c> or <c>Closed</c>, the photo of the other member and what they have read are null: neither of
/// the two learns anything new about the other.
/// </remarks>
public class ConversationDTO
{
    public required Guid Id { get; init; }

    /// <summary>The other one of the two.</summary>
    public required ConversationPartnerDTO Member { get; init; }

    public required ConversationWriting Writing { get; init; }

    /// <summary>The number of the newest message, or 0. Also when the reader has deleted that message.</summary>
    public required long LastSeq { get; init; }

    /// <summary>The newest message that the reader has not deleted.</summary>
    public required MessagePreviewDTO? LastMessage { get; init; }

    /// <summary>How many messages the reader has not read.</summary>
    public required int Unread { get; init; }

    /// <summary>Up to which number the reader has read.</summary>
    public required long MyReadSeq { get; init; }

    /// <summary>Up to which number a browser of the other member has the messages.</summary>
    public required long? OtherDeliveredSeq { get; init; }

    /// <summary>Up to which number the other member has read.</summary>
    public required long? OtherReadSeq { get; init; }

    public required DateTime? OtherReadAt { get; init; }
}
