using CommonLibraries;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.Extensions.Logging;

namespace LetsDate.Database;

/// <summary>Creates a context for any engine.</summary>
public static class AppDbFactory
{
    /// <summary>The oldest version that MySQL still maintains. Asking the server for its own would need it at every start of a tool.</summary>
    private static readonly MySqlServerVersion mySqlVersion = new(new Version(8, 4, 0));

    /// <summary>A context outside the services of the application, for commands and tests.</summary>
    public static AppDb Create(DatabaseConnection database) => database.Type switch
    {
        DbType.Sqlite => new SqliteDb(optionsOf<SqliteDb>(database)),
        DbType.Postgres => new PostgresDb(optionsOf<PostgresDb>(database)),
        DbType.SqlServer => new SqlServerDb(optionsOf<SqlServerDb>(database)),
        DbType.MySql => new MySqlDb(optionsOf<MySqlDb>(database)),
        _ => throw new ArgumentOutOfRangeException(nameof(database), database.Type, null)
    };

    internal static void Configure(DbContextOptionsBuilder options, DatabaseConnection database)
    {
        switch (database.Type)
        {
            case DbType.Sqlite:
                options.UseSqlite(database.ConnectionString);
                break;
            case DbType.Postgres:
                options.UseNpgsql(database.ConnectionString);
                break;
            case DbType.SqlServer:
                options.UseSqlServer(database.ConnectionString);
                break;
            case DbType.MySql:
                options.UseMySql(database.ConnectionString, mySqlVersion);
                break;
            default:
                throw new ArgumentOutOfRangeException(nameof(database), database.Type, null);
        }
        // After the engine, because it moves the table with the applied migrations too.
        options.UseSchema(database.Schema);
        // A unique index that refuses the second of two equal rows is part of the plan here, not an error for the log. Everything
        // else arrives as an exception, which whoever handles it logs.
        options.ConfigureWarnings(warnings => warnings.Log(
            (RelationalEventId.CommandError, LogLevel.Debug), (RelationalEventId.ConnectionError, LogLevel.Debug),
            (CoreEventId.SaveChangesFailed, LogLevel.Debug)));
    }

    private static DbContextOptions<TDb> optionsOf<TDb>(DatabaseConnection database) where TDb : AppDb
    {
        var options = new DbContextOptionsBuilder<TDb>();
        Configure(options, database);
        return options.Options;
    }
}

// For "dotnet ef migrations add", which only needs the engine. Nothing connects to these addresses.
internal sealed class SqliteDesignFactory : IDesignTimeDbContextFactory<SqliteDb>
{
    public SqliteDb CreateDbContext(string[] args) => (SqliteDb)AppDbFactory.Create(new(DbType.Sqlite, "Data Source=design.db", null));
}

internal sealed class PostgresDesignFactory : IDesignTimeDbContextFactory<PostgresDb>
{
    public PostgresDb CreateDbContext(string[] args) => (PostgresDb)AppDbFactory.Create(new(DbType.Postgres, "Host=localhost", null));
}

internal sealed class SqlServerDesignFactory : IDesignTimeDbContextFactory<SqlServerDb>
{
    public SqlServerDb CreateDbContext(string[] args) => (SqlServerDb)AppDbFactory.Create(new(DbType.SqlServer, "Server=localhost", null));
}

internal sealed class MySqlDesignFactory : IDesignTimeDbContextFactory<MySqlDb>
{
    public MySqlDb CreateDbContext(string[] args) => (MySqlDb)AppDbFactory.Create(new(DbType.MySql, "Server=localhost", null));
}
