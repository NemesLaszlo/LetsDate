using CommonLibraries;
using LetsDate.Common;
using LetsDate.Common.Services.Accounts;
using LetsDate.Common.Services.Transactions;
using LetsDate.Database.Services;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Storage;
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

    /// <summary>
    /// Registers <see cref="AppDb"/> for the engine in the section <c>DatabaseSettings</c>, the query of the accounts, and the transactions that
    /// several features share.
    /// </summary>
    public static IServiceCollection AddDatabase(this IServiceCollection services, IConfiguration configuration, DataFolder data)
    {
        var type = configuration.ReadChoice<DbType>(TypeSetting, []);
        var connectionString = configuration[ConnectionSetting] ?? "";
        if (type == DbType.Sqlite)
            connectionString = inDataFolder(connectionString, data);
        var database = new DatabaseConnection(type, connectionString, configuration[SchemaSetting] is { Length: > 0 } schema ? schema : null);
        services.AddSingleton(database).AddSingleton(data)
            .AddScoped<IAccountQuery, AccountQuery>().AddScoped<ITransactionService, TransactionService>();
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

    // SQLite would start a relative path at the folder in which the application was started, and make a new, empty database there.
    private static string inDataFolder(string connectionString, DataFolder data)
    {
        var parts = new SqliteConnectionStringBuilder(connectionString);
        if (parts.DataSource.Length == 0)
            parts.DataSource = "letsdate.db";
        // These are no paths: a database in memory, an address, and a folder that the program names.
        var isPath = parts.Mode != SqliteOpenMode.Memory && parts.DataSource != ":memory:" && !parts.DataSource.StartsWith('|')
            && !parts.DataSource.StartsWith("file:", StringComparison.OrdinalIgnoreCase);
        if (isPath)
            parts.DataSource = Path.GetFullPath(parts.DataSource, data.Path);
        return parts.ConnectionString;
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

    /// <summary>Creates the data folder for a SQLite database: SQLite creates its file, but no folder.</summary>
    public static void PrepareDatabaseFolder(this IServiceProvider services)
    {
        if (services.GetRequiredService<DatabaseConnection>().Type == DbType.Sqlite)
            Directory.CreateDirectory(services.GetRequiredService<DataFolder>().Path);
    }

    /// <summary>Creates or updates the database. When several servers start together, one does it and the others wait.</summary>
    public static async Task MigrateDatabaseAsync(this IServiceProvider services, ILogger log)
    {
        services.PrepareDatabaseFolder();
        await using var scope = services.CreateAsyncScope();
        var database = scope.ServiceProvider.GetRequiredService<AppDb>().Database;
        // Fails when the server is away or refuses the login; a missing database is fine. The lock would log a warning with a stack
        // trace first, and then go on to the same failure. Entity Framework repeats a refused login at SQL Server for about a minute.
        await database.GetService<IRelationalDatabaseCreator>().ExistsAsync();
        await database.MigrateWithLockAsync(log);
    }
}
