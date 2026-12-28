using LetsDate.Common;
using LetsDate.Common.Services.Accounts;
using LetsDate.Common.Services.Transactions;
using LetsDate.Common.Settings;
using LetsDate.Database.Services;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace LetsDate.Database;

public static class StartupExtensions
{
    private const string Section = "ConnectionStrings";
    private const string TypeSetting = $"{Section}:InternalDbType";
    private const string ConnectionSetting = $"{Section}:InternalDb";
    private const string SchemaSetting = $"{Section}:Schema";
    private const string MySqlVersionSetting = $"{Section}:MySqlServerVersion";

    /// <summary>
    /// Registers <see cref="AppDb"/> for the database in the section <c>ConnectionStrings</c>, the query of the accounts, and the
    /// transactions that several features share.
    /// </summary>
    /// <returns>Which database it is.</returns>
    public static DatabaseInfo AddDatabase(this IServiceCollection services, IConfiguration config)
    {
        var database = readConnection(config);
        services.AddSingleton(database);
        services.AddScoped<IAccountQuery, AccountQuery>();
        services.AddScoped<ITransactionService, TransactionService>();

        switch (database.Type)
        {
            case InternalDbType.Sqlite:
                services.AddDbContext<AppDb, SqliteDb>(options => AppDbFactory.Configure(options, database));
                break;
            case InternalDbType.MsSql:
                services.AddDbContext<AppDb, SqlServerDb>(options => AppDbFactory.Configure(options, database));
                break;
            case InternalDbType.Postgres:
                services.AddDbContext<AppDb, PostgresDb>(options => AppDbFactory.Configure(options, database));
                break;
            case InternalDbType.MySql:
                services.AddDbContext<AppDb, MySqlDb>(options => AppDbFactory.Configure(options, database));
                break;
            default:
                throw new ArgumentOutOfRangeException(nameof(config), database.Type, null);
        }
        return describe(database);
    }

    /// <summary>What is wrong with the settings, one sentence each.</summary>
    public static IEnumerable<string> CheckDatabaseSettings(IConfiguration config)
    {
        var problems = new List<string>();
        config.ReadChoice<InternalDbType>(TypeSetting, problems);
        if (problems.Count > 0)
            return problems;

        var database = readConnection(config);
        var because = $"{TypeSetting} is \"{database.Type}\"";
        if (database.Type != InternalDbType.Sqlite)
        {
            problems.Require(because, (ConnectionSetting, database.ConnectionString));
            if (isSqliteFile(database.ConnectionString))
                problems.Add($"{because}, but {ConnectionSetting} still names a file of SQLite.");
        }
        if (database.Type is InternalDbType.Sqlite or InternalDbType.MySql && database.Schema != null)
            problems.Add($"{because}, which has no schemas, but {SchemaSetting} is set.");
        if (database.MySqlServerVersion != null && !Version.TryParse(database.MySqlServerVersion, out _))
            problems.Add($"{MySqlVersionSetting} has to be a version, such as 8.4.0.");
        if (problems.Count > 0)
            return problems;

        // This reads the connection string and connects to nothing. A connection string for another kind of database fails here.
        try
        {
            describe(database);
        }
        catch (Exception ex) when (ex is ArgumentException or FormatException)
        {
            // The message names the unknown word, never a value.
            problems.Add($"{because}, but {ConnectionSetting} cannot be read: {ex.Message}");
        }
        return problems;
    }

    private static DatabaseConnection readConnection(IConfiguration config)
    {
        var type = config.ReadChoice<InternalDbType>(TypeSetting, []);
        var connectionString = config[ConnectionSetting] ?? "";
        if (type == InternalDbType.Sqlite && connectionString.Length == 0)
            connectionString = "Data Source=database.db";
        return new(type, connectionString, valueOf(SchemaSetting), valueOf(MySqlVersionSetting));

        string? valueOf(string setting) => string.IsNullOrEmpty(config[setting]) ? null : config[setting];
    }

    private static DatabaseInfo describe(DatabaseConnection database)
    {
        using var db = AppDbFactory.Create(database);
        var connection = db.Database.GetDbConnection();
        // SQLite has one database in a file and calls it "main".
        var name = database.Type == InternalDbType.Sqlite ? "" : connection.Database;
        return new(database.Type, connection.DataSource, name);
    }

    // The settings ship with a file of SQLite. SQL Server would take its name for the name of a server, and look for that a long time.
    private static bool isSqliteFile(string connectionString)
    {
        try
        {
            return new SqliteConnectionStringBuilder(connectionString).DataSource.Length > 0;
        }
        catch (ArgumentException) // it has words that SQLite does not know, such as a server or a user
        {
            return false;
        }
    }
}
