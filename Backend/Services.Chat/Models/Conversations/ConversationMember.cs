using CommonLibraries;
using LetsDate.Services.Members.Models.Members;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace LetsDate.Services.Chat.Models.Conversations;

/// <summary>A conversation as one of its two members has it. Each conversation has two of these rows.</summary>
public class ConversationMember : DbModel<ConversationMember>
{
    public required Guid ConversationId { get; init; }

    public required Guid MemberId { get; init; }

    /// <summary>The other one of the two, so that the list needs no second look at the conversation.</summary>
    public required Guid OtherMemberId { get; init; }

    /// <summary>The number of the newest message that this member wrote, or 0. The list "Outbox" asks for it.</summary>
    public long LastOwnSeq { get; set; }

    /// <summary>A browser of this member has everything up to this number. It only goes up.</summary>
    public long LastDeliveredSeq { get; set; }

    /// <summary>This member has seen everything up to this number. It only goes up.</summary>
    public long LastReadSeq { get; set; }

    public DateTime? LastReadAt { get; set; }

    /// <summary>
    /// How many messages of the other one wait to be read. It is stored, because every page shows the sum. A message adds one, and a read
    /// mark counts again, both while they hold the row of the conversation.
    /// </summary>
    public int UnreadCount { get; set; }

    /// <summary>The same as in <see cref="Conversation"/>, so that one index gives the list of a member in its order.</summary>
    public DateTime? LastMessageAt { get; set; }

    protected override void OnModelCreating(EntityTypeBuilder<ConversationMember> builder)
    {
        builder.HasKey(m => new { m.ConversationId, m.MemberId });
        builder.HasOne<Conversation>().WithMany().HasForeignKey(m => m.ConversationId).OnDelete(DeleteBehavior.NoAction);
        builder.HasOne<Member>().WithMany().HasForeignKey(m => m.MemberId).OnDelete(DeleteBehavior.NoAction);
        builder.HasOne<Member>().WithMany().HasForeignKey(m => m.OtherMemberId).OnDelete(DeleteBehavior.NoAction);
        // The conversations of a member, newest first.
        builder.HasIndex(m => new { m.MemberId, m.LastMessageAt });
        builder.ToTable(table => table.HasCheckConstraint("CK_ConversationMembers_UnreadCount", "[UnreadCount] >= 0"));
    }
}
