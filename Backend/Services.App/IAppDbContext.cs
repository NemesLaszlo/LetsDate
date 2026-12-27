using CommonLibraries;
using LetsDate.Services.App.Jobs;
using Microsoft.EntityFrameworkCore;

namespace LetsDate.Services.App;

/// <summary>The tables of this service.</summary>
public interface IAppDbContext : IDbContext
{
    DbSet<JobRun> JobRuns { get; }
}
