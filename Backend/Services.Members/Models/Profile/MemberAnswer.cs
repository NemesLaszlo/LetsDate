using CommonLibraries;
using LetsDate.Services.Members.Models.Members;
using LetsDate.Services.Members.Settings;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace LetsDate.Services.Members.Models.Profile;

/// <summary>What a member answers to a question.</summary>
public class MemberAnswer : DbModel<MemberAnswer>
{
    public required Guid MemberId { get; init; }

    /// <summary>The place on the profile, from 0.</summary>
    public required int Position { get; init; }

    public required Guid QuestionId { get; init; }

    /// <summary>
    /// The question as the member read it. An administrator can write it anew, and the old answer would then belong to another question.
    /// </summary>
    public required string QuestionText { get; init; }

    public required string Answer { get; init; }

    protected override void OnModelCreating(EntityTypeBuilder<MemberAnswer> builder)
    {
        builder.HasKey(a => new { a.MemberId, a.Position });
        builder.Property(a => a.Position).ValueGeneratedNever();
        builder.Property(a => a.QuestionText).HasMaxLength(ProfileLimits.QuestionLength);
        builder.Property(a => a.Answer).HasMaxLength(ProfileLimits.AnswerLength);
        builder.HasOne<Member>().WithMany().HasForeignKey(a => a.MemberId).OnDelete(DeleteBehavior.NoAction);
        builder.HasOne<Question>().WithMany().HasForeignKey(a => a.QuestionId).OnDelete(DeleteBehavior.NoAction);
        // Nobody answers a question twice.
        builder.HasIndex(a => new { a.MemberId, a.QuestionId }).IsUnique();
        builder.ToTable(table => table.HasCheckConstraint("CK_MemberAnswers_Position", "[Position] >= 0"));
    }
}
