namespace LetsDate.Common.Settings;

/// <summary>The databases, as in the setting <c>ConnectionStrings:InternalDbType</c>. The first one is the default.</summary>
public enum InternalDbType
{
    /// <summary>A file, for a single node. The default.</summary>
    Sqlite,

    /// <summary>Microsoft SQL Server and Azure SQL.</summary>
    MsSql,

    /// <summary>PostgreSQL.</summary>
    Postgres,

    /// <summary>MySQL.</summary>
    MySql
}
