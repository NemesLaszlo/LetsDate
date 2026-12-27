namespace LetsDate.Database;

/// <summary>The database that the settings name.</summary>
/// <param name="Type">The engine.</param>
/// <param name="ConnectionString">Where it is.</param>
/// <param name="Schema">The schema of the tables, or null for the default one.</param>
public sealed record DatabaseConnection(DbType Type, string ConnectionString, string? Schema);
