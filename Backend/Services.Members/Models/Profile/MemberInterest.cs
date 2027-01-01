using CommonLibraries;
using LetsDate.Services.Members.Models.Members;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace LetsDate.Services.Members.Models.Profile;

/// <summary>A member has an interest.</summary>
public class MemberInterest : DbModel<MemberInterest>
{
    public required Guid MemberId { get; init; }

    public required Guid InterestId { get; init; }

    protected override void OnModelCreating(EntityTypeBuilder<MemberInterest> builder)
    {
        builder.HasKey(i => new { i.MemberId, i.InterestId });
        builder.HasOne<Member>().WithMany().HasForeignKey(i => i.MemberId).OnDelete(DeleteBehavior.NoAction);
        builder.HasOne<Interest>().WithMany().HasForeignKey(i => i.InterestId).OnDelete(DeleteBehavior.NoAction);
        // The members with an interest, for the filter.
        builder.HasIndex(i => new { i.InterestId, i.MemberId });
    }
}
