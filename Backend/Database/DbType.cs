namespace LetsDate.Database;

/// <summary>The engines, as in the setting <c>DatabaseSettings:Type</c>. The first one is the default.</summary>
public enum DbType
{
    /// <summary>A file, for one server. The default.</summary>
    Sqlite,

    /// <summary>PostgreSQL.</summary>
    Postgres,

    /// <summary>Microsoft SQL Server and Azure SQL.</summary>
    SqlServer,

    /// <summary>MySQL.</summary>
    MySql
}
