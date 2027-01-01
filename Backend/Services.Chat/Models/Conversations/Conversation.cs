using CommonLibraries;
using LetsDate.Services.Members.Models.Members;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace LetsDate.Services.Chat.Models.Conversations;

/// <summary>Everything that two members write to each other. Two members have one conversation at most.</summary>
/// <remarks>
/// This row is the lock of the conversation. A message, a read mark, a block and the deletion of an account first raise
/// <see cref="Revision"/>, which holds the row until the end of the transaction, and only then look at the rules. So a block and a message
/// that cross can never both succeed.
/// </remarks>
public class Conversation : DbModel<Conversation>
{
    public Guid Id { get; init; } = Guid.CreateVersion7();

    /// <summary>The member with the smaller id, as <see cref="Guid.CompareTo(Guid)"/> orders them. So there is one way to write a pair.</summary>
    public required Guid MemberLowId { get; init; }

    /// <summary>The member with the larger id.</summary>
    public required Guid MemberHighId { get; init; }

    /// <summary>
    /// The number of the newest message. Each message takes the next one while it holds this row. So whoever has read up to a number has
    /// missed nothing before it.
    /// </summary>
    public long LastSeq { get; set; }

    /// <summary>Has no meaning of its own. Raising it takes the row, see the remarks of the class.</summary>
    public long Revision { get; set; }

    /// <summary>Null until somebody writes. Such a conversation is in no list.</summary>
    public DateTime? LastMessageAt { get; set; }

    public required DateTime CreatedAt { get; init; }

    protected override void OnModelCreating(EntityTypeBuilder<Conversation> builder)
    {
        builder.Property(c => c.Id).ValueGeneratedNever();
        builder.HasOne<Member>().WithMany().HasForeignKey(c => c.MemberLowId).OnDelete(DeleteBehavior.NoAction);
        builder.HasOne<Member>().WithMany().HasForeignKey(c => c.MemberHighId).OnDelete(DeleteBehavior.NoAction);
        // Two people who write to each other for the first time at the same moment get one conversation.
        builder.HasIndex(c => new { c.MemberLowId, c.MemberHighId }).IsUnique();
        builder.ToTable(table => table.HasCheckConstraint("CK_Conversations_LastSeq", "[LastSeq] >= 0"));
    }
}
