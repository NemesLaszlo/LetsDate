using CommonLibraries;
using CommonLibraries.AspNetCore.DatabaseCli;
using LetsDate.Common.Settings;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;

namespace LetsDate.Database;

/// <summary>Creates a context for any engine.</summary>
public static class AppDbFactory
{
    /// <summary>The oldest version that MySQL still maintains. Asking the server for its own would need it at every start of a tool.</summary>
    private const string DefaultMySqlVersion = "8.4.0";

    /// <summary>A context outside the services of the application, for commands and tests.</summary>
    public static AppDb Create(DatabaseConnection database) => database.Type switch
    {
        InternalDbType.Sqlite => new SqliteDb(optionsOf<SqliteDb>(database)),
        InternalDbType.Postgres => new PostgresDb(optionsOf<PostgresDb>(database)),
        InternalDbType.MsSql => new SqlServerDb(optionsOf<SqlServerDb>(database)),
        InternalDbType.MySql => new MySqlDb(optionsOf<MySqlDb>(database)),
        _ => throw new ArgumentOutOfRangeException(nameof(database), database.Type, null)
    };

    /// <summary>A context for a command.</summary>
    /// <param name="asked">What the command line names. Null values mean the database of the settings.</param>
    /// <param name="services">The services of the application.</param>
    public static AppDbContext CreateForCommand(DbInfo<InternalDbType> asked, IServiceProvider services)
    {
        var own = services.GetRequiredService<DatabaseConnection>();
        if (asked.ConnectionString != null)
            return Create(own with { Type = asked.Type ?? own.Type, ConnectionString = asked.ConnectionString, Schema = asked.Schema });
        if (asked.Type != null && asked.Type != own.Type)
            throw new InvalidOperationException($"The settings name a database of the type {own.Type}. Give a connection string for {asked.Type} too.");
        return Create(own with { Schema = asked.Schema ?? own.Schema });
    }

    internal static void Configure(DbContextOptionsBuilder options, DatabaseConnection database)
    {
        switch (database.Type)
        {
            case InternalDbType.Sqlite:
                options.UseSqlite(database.ConnectionString);
                break;
            case InternalDbType.Postgres:
                options.UseNpgsql(database.ConnectionString);
                break;
            case InternalDbType.MsSql:
                options.UseSqlServer(database.ConnectionString);
                break;
            case InternalDbType.MySql:
                options.UseMySql(database.ConnectionString, new MySqlServerVersion(database.MySqlServerVersion ?? DefaultMySqlVersion));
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
    public SqliteDb CreateDbContext(string[] args) => (SqliteDb)AppDbFactory.Create(new(InternalDbType.Sqlite, "Data Source=design.db", null));
}

internal sealed class PostgresDesignFactory : IDesignTimeDbContextFactory<PostgresDb>
{
    public PostgresDb CreateDbContext(string[] args) => (PostgresDb)AppDbFactory.Create(new(InternalDbType.Postgres, "Host=localhost", null));
}

internal sealed class SqlServerDesignFactory : IDesignTimeDbContextFactory<SqlServerDb>
{
    public SqlServerDb CreateDbContext(string[] args) => (SqlServerDb)AppDbFactory.Create(new(InternalDbType.MsSql, "Server=localhost", null));
}

internal sealed class MySqlDesignFactory : IDesignTimeDbContextFactory<MySqlDb>
{
    public MySqlDb CreateDbContext(string[] args) => (MySqlDb)AppDbFactory.Create(new(InternalDbType.MySql, "Server=localhost", null));
}
