using LetsDate.Common.Settings;
using LetsDate.Services.FileStorage.Settings;

namespace LetsDate.Startup;

/// <summary>
/// Names the settings that do not work with a second node as they are. The application cannot see how many nodes there are, so this is a warning on
/// Kubernetes, where a second node is one number away, and one line of information everywhere else.
/// </summary>
internal static class MultiNodeAdvice
{
    // Kubernetes sets this variable in every container.
    private const string KubernetesVariable = "KUBERNETES_SERVICE_HOST";

    public static void Log(IConfiguration config, ILogger log)
    {
        var isKubernetes = !string.IsNullOrEmpty(Environment.GetEnvironmentVariable(KubernetesVariable));
        Log(config, log, isKubernetes);
    }

    internal static void Log(IConfiguration config, ILogger log, bool isKubernetes)
    {
        var found = findSettings(config);
        if (found.Count == 0)
            return;

        if (!isKubernetes)
        {
            log.LogInformation("Before you add a second node, look at these settings: {Settings}. A multi-node installation needs a database "
                + "server, Redis, and a file storage that all nodes reach", string.Join(", ", found.Keys));
            return;
        }
        foreach (var (setting, problem) in found)
            log.LogWarning("{Setting} {Problem}", setting, problem);
    }

    /// <summary>The settings, each with what goes wrong as soon as there is a second node.</summary>
    private static Dictionary<string, string> findSettings(IConfiguration config)
    {
        var found = new Dictionary<string, string>();
        if (config.GetValue<InternalDbType>("ConnectionStrings:InternalDbType") == InternalDbType.Sqlite)
            found["ConnectionStrings:InternalDbType Sqlite"] = "supports a single node only: every node would have a database of its own. "
                + "Multi-node installations need MsSql, Postgres or MySql";

        // The settings are checked already, and anything but Redis is InMemory.
        if (!string.Equals(config["CacheSettings:Type"], "Redis", StringComparison.OrdinalIgnoreCase))
            found["CacheSettings:Type InMemory"] = "supports a single node only: chat messages and the online status would not reach people on "
                + "the other nodes at once. Multi-node installations need Redis";

        if (config.GetValue<FileStoreType>("FileStorage:Type") == FileStoreType.Physical)
            found["FileStorage:Type Physical"] = "needs a folder that all nodes share in FileStorage:Physical:RootPath. Otherwise photos are "
                + "missing on the nodes that did not store them";
        return found;
    }
}
