using Microsoft.Extensions.Configuration;

namespace LetsDate.Common;

/// <summary>The folder for everything the application keeps on the disk: the database file and the files, unless settings say otherwise.</summary>
public sealed record DataFolder(string Path)
{
    public const string Setting = "DataFolder";

    /// <summary>Reads the setting. A relative path starts at the folder of the application.</summary>
    public static DataFolder From(IConfiguration configuration, string contentRoot) =>
        new(System.IO.Path.GetFullPath(configuration[Setting] is { Length: > 0 } path ? path : "data", contentRoot));

    /// <summary>The full path of something in the folder.</summary>
    public string PathOf(string name) => System.IO.Path.Combine(Path, name);
}
