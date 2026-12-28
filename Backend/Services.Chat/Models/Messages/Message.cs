using CommonLibraries;
using LetsDate.Services.Chat.Models.Conversations;
using LetsDate.Services.Chat.Settings;
using LetsDate.Services.Members.Models.Members;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace LetsDate.Services.Chat.Models.Messages;

/// <summary>A message. It exists as soon as its row is saved, whether or not anybody was told about it.</summary>
public class Message : DbModel<Message>
{
    public Guid Id { get; init; } = Guid.CreateVersion7();

    public required Guid ConversationId { get; init; }

    /// <summary>Its place in the conversation, see <see cref="Conversation.LastSeq"/>.</summary>
    public required long Seq { get; init; }

    public required Guid SenderId { get; init; }

    /// <summary>
    /// Chosen by the browser and kept when it sends again. A browser that got no answer cannot know whether the message was saved.
    /// </summary>
    public required Guid ClientMessageId { get; init; }

    public required MessageKind Kind { get; init; }

    /// <summary>The text, or what is written below the picture, perhaps empty.</summary>
    public required string Text { get; init; }

    /// <summary>The folder of the picture in the file store. Null for a text, like the two sizes.</summary>
    public Guid? PictureId { get; init; }

    /// <summary>The width of the large picture in pixels, so that the page keeps its place while it loads.</summary>
    public int? PictureWidth { get; init; }

    public int? PictureHeight { get; init; }

    public required DateTime CreatedAt { get; init; }

    /// <summary>The sender does not want to see it any more. The other one still does. When both have deleted it, the row goes.</summary>
    public bool DeletedBySender { get; set; }

    public bool DeletedByRecipient { get; set; }

    protected override void OnModelCreating(EntityTypeBuilder<Message> builder)
    {
        builder.Property(m => m.Id).ValueGeneratedNever();
        builder.Property(m => m.Text).HasMaxLength(ChatLimits.MessageLength);
        builder.HasOne<Conversation>().WithMany().HasForeignKey(m => m.ConversationId).OnDelete(DeleteBehavior.NoAction);
        builder.HasOne<Member>().WithMany().HasForeignKey(m => m.SenderId).OnDelete(DeleteBehavior.NoAction);
        builder.HasIndex(m => new { m.ConversationId, m.Seq }).IsUnique();
        // A message that is sent again is found and not stored twice.
        builder.HasIndex(m => new { m.ConversationId, m.SenderId, m.ClientMessageId }).IsUnique();
        // How many a member wrote in the last minute.
        builder.HasIndex(m => new { m.SenderId, m.CreatedAt });
        builder.ToTable(table => table.HasCheckConstraint("CK_Messages_Seq", "[Seq] > 0"));
    }
}
