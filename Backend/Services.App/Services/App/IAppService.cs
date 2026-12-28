using LetsDate.Common.Settings;

namespace LetsDate.Services.App.Services.App;

/// <summary>What this node knows about itself.</summary>
public interface IAppService
{
    /// <summary>The id of this run. Every node has its own, and a new one after each start.</summary>
    Guid InstanceId { get; }

    /// <summary>When the start began, in UTC.</summary>
    DateTime Started { get; }

    /// <summary>The version of the application, such as <c>2.0.0</c>.</summary>
    string Version { get; }

    /// <summary>The folder of the application. The settings are there, and relative paths in the settings start there.</summary>
    string Folder { get; }

    InternalDbType DatabaseType { get; }

    /// <summary>The server of the database, or the file of SQLite.</summary>
    string DatabaseServer { get; }

    /// <summary>The name of the database on its server.</summary>
    string DatabaseName { get; }
}
