using CommonLibraries;
using LetsDate.Services.App.Models.Jobs;
using Microsoft.EntityFrameworkCore;

namespace LetsDate.Services.App;

/// <summary>The tables of the scheduled jobs.</summary>
public interface IJobRunDbContext : IDbContext
{
    DbSet<JobRun> JobRuns { get; }
}
