using CommonLibraries;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace LetsDate.Services.Members.Models.CleanUp;

/// <summary>
/// A folder in the file store that has to go. The row is written together with the change that makes the folder useless, because the store
/// cannot take part in a transaction. So a server that dies in between leaves work and no lost files.
/// </summary>
public class FileCleanup : DbModel<FileCleanup>
{
    public const int PathLength = 300;

    public Guid Id { get; init; } = Guid.CreateVersion7();

    /// <summary>The folder without a slash at the end, such as <c>photos/&lt;member id&gt;</c>.</summary>
    public required string Path { get; init; }

    public required DateTime CreatedAt { get; init; }

    protected override void OnModelCreating(EntityTypeBuilder<FileCleanup> builder)
    {
        builder.Property(c => c.Id).ValueGeneratedNever();
        builder.Property(c => c.Path).HasMaxLength(PathLength);
    }
}
