using CommonLibraries;
using CommonLibraries.AspNetCore.DatabaseCli;
using LetsDate.Database;

namespace LetsDate;

/// <summary>Finds the database that a command is about.</summary>
internal static class DatabaseCommands
{
    /// <param name="asked">What the command line names. Null values mean the database of the settings.</param>
    /// <param name="services">The services of the application.</param>
    public static AppDbContext CreateContext(DbInfo<DbType> asked, IServiceProvider services)
    {
        var own = services.GetRequiredService<DatabaseConnection>();
        if (asked.ConnectionString != null)
            return AppDbFactory.Create(new(asked.Type ?? own.Type, asked.ConnectionString, asked.Schema));
        if (asked.Type is { } type && type != own.Type)
            throw new InvalidOperationException($"The settings name a database of the type {own.Type}. Give a connection string for {type} too.");
        services.PrepareDatabaseFolder(); // a command can come before the first start
        return AppDbFactory.Create(own with { Schema = asked.Schema ?? own.Schema });
    }
}
