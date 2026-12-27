using CommonLibraries;
using LetsDate.Common;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;

namespace LetsDate.Database;

public static class Startup
{
    private const string Section = "DatabaseSettings";
    private const string TypeSetting = $"{Section}:Type";
    private const string ConnectionSetting = $"{Section}:ConnectionString";
    private const string SchemaSetting = $"{Section}:Schema";

    /// <summary>Registers <see cref="AppDb"/> for the engine in the section <c>DatabaseSettings</c>.</summary>
    public static IServiceCollection AddDatabase(this IServiceCollection services, IConfiguration configuration, DataFolder data)
    {
        var type = configuration.ReadChoice<DbType>(TypeSetting, []);
        var connectionString = configuration[ConnectionSetting] is { Length: > 0 } own
            ? own
            : new SqliteConnectionStringBuilder { DataSource = data.PathOf("letsdate.db") }.ConnectionString;
        var database = new DatabaseConnection(type, connectionString, configuration[SchemaSetting] is { Length: > 0 } schema ? schema : null);
        services.AddSingleton(database);
        return type switch
        {
            DbType.Sqlite => services.AddDbContext<AppDb, SqliteDb>(configure),
            DbType.Postgres => services.AddDbContext<AppDb, PostgresDb>(configure),
            DbType.SqlServer => services.AddDbContext<AppDb, SqlServerDb>(configure),
            DbType.MySql => services.AddDbContext<AppDb, MySqlDb>(configure),
            _ => throw new ArgumentOutOfRangeException(nameof(configuration), type, null)
        };

        void configure(DbContextOptionsBuilder options) => AppDbFactory.Configure(options, database);
    }

    /// <summary>What is wrong with the settings, one sentence each.</summary>
    public static IEnumerable<string> CheckDatabaseSettings(IConfiguration configuration)
    {
        var problems = new List<string>();
        var type = configuration.ReadChoice<DbType>(TypeSetting, problems);
        if (problems.Count > 0)
            return problems;
        var because = $"{TypeSetting} is \"{type}\"";
        if (type != DbType.Sqlite)
            problems.Require(because, (ConnectionSetting, configuration[ConnectionSetting]));
        if (type is DbType.Sqlite or DbType.MySql && !string.IsNullOrEmpty(configuration[SchemaSetting]))
            problems.Add($"{because}, which has no schemas, but {SchemaSetting} is set.");
        if (problems.Count > 0 || string.IsNullOrEmpty(configuration[ConnectionSetting]))
            return problems;
        // Reads the connection string, and connects to nothing. A connection string of another engine fails here.
        try
        {
            using var db = AppDbFactory.Create(new(type, configuration[ConnectionSetting]!, null));
            db.Database.GetDbConnection();
        }
        catch (Exception ex) when (ex is ArgumentException or FormatException)
        {
            // Its message names the unknown word, never a value.
            problems.Add($"{because}, but {ConnectionSetting} cannot be read: {ex.Message}");
        }
        return problems;
    }

    /// <summary>Creates or updates the database. When several servers start together, one does it and the others wait.</summary>
    public static async Task MigrateDatabaseAsync(this IServiceProvider services, ILogger log)
    {
        await using var scope = services.CreateAsyncScope();
        await scope.ServiceProvider.GetRequiredService<AppDb>().Database.MigrateWithLockAsync(log);
    }
}
