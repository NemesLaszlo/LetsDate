using CommonLibraries;
using LetsDate.Common.Settings;
using LetsDate.Services.Members.Models.Members;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace LetsDate.Services.Members.Models.Photos;

/// <summary>A square photo of a member. Its files are in the file store, in a folder of their own.</summary>
public class Photo : DbModel<Photo>
{
    public Guid Id { get; init; } = Guid.CreateVersion7();

    /// <summary>Whose it is.</summary>
    public required Guid MemberId { get; init; }

    /// <summary>
    /// The place in the member's order, smallest first. Numbers can be missing, and for a moment two photos have the same one while they
    /// change places. So this is not unique.
    /// </summary>
    public required int Position { get; set; }

    public required PhotoState State { get; set; }

    /// <summary>Why a moderator rejected it. The member and the moderators read it.</summary>
    public string? RejectReason { get; set; }

    /// <summary>The side of the largest stored picture in pixels.</summary>
    public required int Size { get; init; }

    public required DateTime CreatedAt { get; init; }

    public DateTime? ReviewedAt { get; set; }

    /// <summary>The moderator. No foreign key: a photo does not keep the account of a moderator from being deleted.</summary>
    public Guid? ReviewedById { get; set; }

    protected override void OnModelCreating(EntityTypeBuilder<Photo> builder)
    {
        builder.Property(p => p.Id).ValueGeneratedNever();
        builder.Property(p => p.RejectReason).HasMaxLength(PhotoLimits.RejectReasonLength);
        builder.HasOne<Member>().WithMany().HasForeignKey(p => p.MemberId).OnDelete(DeleteBehavior.NoAction);
        builder.HasIndex(p => new { p.MemberId, p.Position });
        // The photos that wait for a moderator, oldest first.
        builder.HasIndex(p => new { p.State, p.CreatedAt });
        builder.ToTable(table =>
        {
            table.HasCheckConstraint("CK_Photos_Position", "[Position] >= 0");
            table.HasCheckConstraint("CK_Photos_Size", "[Size] > 0");
        });
    }
}
