using CommonLibraries;
using LetsDate.Services.App;
using LetsDate.Services.App.Models.Jobs;
using Microsoft.EntityFrameworkCore;

namespace LetsDate.Database;

/// <summary>
/// The tables of the application. Each service brings its own and an interface for them. The class for each engine below only
/// separates the migrations.
/// </summary>
public abstract class AppDb(DbContextOptions options) : AppDbContext(options), IJobRunDbContext
{
    public DbSet<JobRun> JobRuns => Set<JobRun>();

    protected override void ConfigureConventions(ModelConfigurationBuilder configurationBuilder) =>
        configurationBuilder.Properties<DateTime>().HaveConversion<UtcConverter>();
}

public class SqliteDb(DbContextOptions<SqliteDb> options) : AppDb(options);

public class PostgresDb(DbContextOptions<PostgresDb> options) : AppDb(options);

public class SqlServerDb(DbContextOptions<SqlServerDb> options) : AppDb(options);

public class MySqlDb(DbContextOptions<MySqlDb> options) : AppDb(options);
