using CommonLibraries;
using LetsDate.Services.Members.Models.Members;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace LetsDate.Services.Members.Models.Likes;

/// <summary>One member likes another. Two rows, one in each direction, make it mutual.</summary>
public class MemberLike : DbModel<MemberLike>
{
    /// <summary>Who likes.</summary>
    public required Guid SourceId { get; init; }

    /// <summary>Who is liked.</summary>
    public required Guid TargetId { get; init; }

    public required DateTime CreatedAt { get; init; }

    protected override void OnModelCreating(EntityTypeBuilder<MemberLike> builder)
    {
        // Liking twice at the same moment gives one row.
        builder.HasKey(l => new { l.SourceId, l.TargetId });
        builder.HasOne<Member>().WithMany().HasForeignKey(l => l.SourceId).OnDelete(DeleteBehavior.NoAction);
        builder.HasOne<Member>().WithMany().HasForeignKey(l => l.TargetId).OnDelete(DeleteBehavior.NoAction);
        // Who likes a member, newest first.
        builder.HasIndex(l => new { l.TargetId, l.CreatedAt });
    }
}
