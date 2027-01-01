using CommonLibraries;
using LetsDate.Services.Members.Models.Members;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace LetsDate.Services.Members.Models.Discover;

/// <summary>
/// A member does not want to see another one on Discover for some time. Nobody ever learns about it: no answer, count, order or message
/// may depend on the passes of somebody else.
/// </summary>
public class MemberPass : DbModel<MemberPass>
{
    /// <summary>Who passed.</summary>
    public required Guid MemberId { get; init; }

    /// <summary>Who was passed.</summary>
    public required Guid TargetId { get; init; }

    /// <summary>When it happened last. Passing the same person again starts the time anew.</summary>
    public required DateTime CreatedAt { get; set; }

    protected override void OnModelCreating(EntityTypeBuilder<MemberPass> builder)
    {
        builder.HasKey(p => new { p.MemberId, p.TargetId });
        builder.HasOne<Member>().WithMany().HasForeignKey(p => p.MemberId).OnDelete(DeleteBehavior.NoAction);
        builder.HasOne<Member>().WithMany().HasForeignKey(p => p.TargetId).OnDelete(DeleteBehavior.NoAction);
        // The old ones, which a job deletes.
        builder.HasIndex(p => p.CreatedAt);
    }
}
