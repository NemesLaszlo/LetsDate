namespace LetsDate.Tests.Infrastructure;

public static class TestFolders
{
    /// <summary>The folder Backend of the repository, for tests that compare its files with the application.</summary>
    public static string Backend
    {
        get
        {
            var folder = new DirectoryInfo(AppContext.BaseDirectory);
            while (!File.Exists(Path.Combine(folder.FullName, "LetsDate.slnx")))
                folder = folder.Parent!;
            return folder.FullName;
        }
    }
}
