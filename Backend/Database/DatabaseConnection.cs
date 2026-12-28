using LetsDate.Common.Settings;

namespace LetsDate.Database;

/// <summary>The database that the section <c>ConnectionStrings</c> names.</summary>
/// <param name="Type">The kind of the database.</param>
/// <param name="ConnectionString">Where it is, and the login.</param>
/// <param name="Schema">The schema of the tables, or null for the default one.</param>
/// <param name="MySqlServerVersion">The version of the MySQL server, or null for the oldest one that is supported.</param>
public sealed record DatabaseConnection(InternalDbType Type, string ConnectionString, string? Schema, string? MySqlServerVersion = null);
