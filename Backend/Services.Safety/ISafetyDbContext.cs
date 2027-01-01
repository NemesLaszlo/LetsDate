using CommonLibraries;
using LetsDate.Services.Safety.Models.Reports;
using Microsoft.EntityFrameworkCore;

namespace LetsDate.Services.Safety;

/// <summary>The table of the reports.</summary>
public interface ISafetyDbContext : IDbContext
{
    DbSet<Report> Reports { get; }
}
