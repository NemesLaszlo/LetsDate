using System.Reflection;
using LetsDate.Common.Settings;

namespace LetsDate.Services.App.Services.App;

internal sealed class AppService(DateTime started, InternalDbType databaseType, string databaseServer, string databaseName, string folder) : IAppService
{
    public Guid InstanceId { get; } = Guid.NewGuid();

    public DateTime Started => started;

    // The build writes "2.0.0+<commit>".
    public string Version { get; } = typeof(AppService).Assembly
        .GetCustomAttribute<AssemblyInformationalVersionAttribute>()!.InformationalVersion.Split('+')[0];

    public string Folder => folder;

    public InternalDbType DatabaseType => databaseType;

    public string DatabaseServer => databaseServer;

    public string DatabaseName => databaseName;
}
