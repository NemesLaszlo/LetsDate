using LetsDate.Common.Settings;

namespace LetsDate.Database;

/// <summary>Which database the application uses, without the login.</summary>
/// <param name="Type">The kind of the database.</param>
/// <param name="Server">The server, or the file of SQLite.</param>
/// <param name="Name">The name of the database on its server.</param>
public sealed record DatabaseInfo(InternalDbType Type, string Server, string Name);
