using CommonLibraries;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace LetsDate.Services.App.Jobs;

/// <summary>
/// When a scheduled job last ran, on whatever server. Each server has a schedule of its own, which can begin when that server
/// starts, so a server asks this row before it does the work.
/// </summary>
public class JobRun : DbModel<JobRun>
{
    /// <summary>The name of the job, which is the key.</summary>
    public required string Job { get; init; }

    /// <summary>When a server last took the job, in UTC. 1970 when none did yet.</summary>
    public DateTime LastClaim { get; set; }

    protected override void OnModelCreating(EntityTypeBuilder<JobRun> builder)
    {
        builder.HasKey(r => r.Job);
        builder.Property(r => r.Job).HasMaxLength(100);
    }
}
