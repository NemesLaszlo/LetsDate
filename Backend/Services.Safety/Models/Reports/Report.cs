using CommonLibraries;
using LetsDate.Services.Members.Models.Members;
using LetsDate.Services.Safety.Settings;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace LetsDate.Services.Safety.Models.Reports;

/// <summary>A member tells the moderators about a member, a photo or a message.</summary>
public class Report : DbModel<Report>
{
    private const int TargetKeyLength = 60;

    public Guid Id { get; init; } = Guid.CreateVersion7();

    /// <summary>Who sent it. Null after that account was deleted.</summary>
    public Guid? ReporterId { get; set; }

    /// <summary>The member whom it concerns, also when it is about a photo or a message. Null after that account was deleted.</summary>
    public Guid? ReportedMemberId { get; set; }

    public required ReportKind Kind { get; init; }

    /// <summary>
    /// The thing itself in one text in lower case, such as <c>photo:&lt;id&gt;</c>, so that one rule covers all kinds. When an account is
    /// deleted, it becomes <c>deleted:&lt;id of the report&gt;</c>.
    /// </summary>
    public required string TargetKey { get; set; }

    /// <summary>The photo of a report about a photo. No foreign key, because its owner can delete it at any time.</summary>
    public Guid? PhotoId { get; set; }

    /// <summary>The message of a report about a message. No foreign key, because both people can delete it at any time.</summary>
    public Guid? MessageId { get; set; }

    public required ReportReason Reason { get; set; }

    /// <summary>What the reporter wrote, perhaps empty.</summary>
    public string Text { get; set; } = "";

    /// <summary>
    /// How it was when somebody reported it, as JSON: the message with the few before it, or the texts of the profile. Moderators cannot
    /// open a conversation, and the texts can be changed before they look. Null for a photo.
    /// </summary>
    public string? Snapshot { get; set; }

    public ReportState State { get; set; }

    public ReportResolution Resolution { get; set; }

    public required DateTime CreatedAt { get; set; }

    public DateTime? ClosedAt { get; set; }

    /// <summary>The moderator. No foreign key: a report does not keep the account of a moderator from being deleted.</summary>
    public Guid? ClosedById { get; set; }

    protected override void OnModelCreating(EntityTypeBuilder<Report> builder)
    {
        builder.Property(r => r.Id).ValueGeneratedNever();
        builder.Property(r => r.TargetKey).HasMaxLength(TargetKeyLength);
        builder.Property(r => r.Text).HasMaxLength(ReportLimits.TextLength);
        builder.HasOne<Member>().WithMany().HasForeignKey(r => r.ReporterId).OnDelete(DeleteBehavior.NoAction);
        builder.HasOne<Member>().WithMany().HasForeignKey(r => r.ReportedMemberId).OnDelete(DeleteBehavior.NoAction);
        // Everybody reports a thing once. Rows without a reporter do not count as the same.
        builder.HasIndex(r => new { r.ReporterId, r.TargetKey }).IsUnique();
        // The list of the moderators, and the reports about a member.
        builder.HasIndex(r => new { r.State, r.CreatedAt });
        builder.HasIndex(r => r.ReportedMemberId);
    }
}
