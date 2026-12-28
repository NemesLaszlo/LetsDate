using CommonLibraries;
using LetsDate.Services.Members.Models.Members;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace LetsDate.Services.Members.Models.Blocks;

/// <summary>One member blocks another. It hides the two from each other, in both directions.</summary>
public class MemberBlock : DbModel<MemberBlock>
{
    public required Guid BlockerId { get; init; }

    public required Guid BlockedId { get; init; }

    public required DateTime CreatedAt { get; init; }

    protected override void OnModelCreating(EntityTypeBuilder<MemberBlock> builder)
    {
        // Blocking twice at the same moment gives one row.
        builder.HasKey(b => new { b.BlockerId, b.BlockedId });
        builder.HasOne<Member>().WithMany().HasForeignKey(b => b.BlockerId).OnDelete(DeleteBehavior.NoAction);
        builder.HasOne<Member>().WithMany().HasForeignKey(b => b.BlockedId).OnDelete(DeleteBehavior.NoAction);
        // Who blocked a member, which every list asks.
        builder.HasIndex(b => b.BlockedId);
    }
}
