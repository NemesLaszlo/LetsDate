using CommonLibraries;
using LetsDate.Services.Members.Settings;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace LetsDate.Services.Members.Models.Profile;

/// <summary>
/// A question that members can answer on their profile. It is never deleted, only switched off, because answers point to it. Pages show
/// the questions in the order in which they were added.
/// </summary>
public class Question : DbModel<Question>
{
    public Guid Id { get; init; } = Guid.CreateVersion7();

    public required string Text { get; set; }

    /// <summary>Whether it can be picked. Answers that are there already stay.</summary>
    public required bool Enabled { get; set; }

    public required DateTime CreatedAt { get; init; }

    protected override void OnModelCreating(EntityTypeBuilder<Question> builder)
    {
        builder.Property(q => q.Id).ValueGeneratedNever();
        builder.Property(q => q.Text).HasMaxLength(ProfileLimits.QuestionLength);
    }
}
