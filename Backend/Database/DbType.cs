namespace LetsDate.Database;

/// <summary>The engines, as in the setting <c>DatabaseSettings:Type</c>. The first one is the default.</summary>
public enum DbType
{
    Sqlite,
    Postgres,
    SqlServer,
    MySql
}

/// <summary>The database that the settings name.</summary>
/// <param name="Type">The engine.</param>
/// <param name="ConnectionString">Where it is.</param>
/// <param name="Schema">The schema of the tables, or null for the default one.</param>
public sealed record DatabaseConnection(DbType Type, string ConnectionString, string? Schema);
