namespace LetsDate.Tests.Infrastructure;

/// <summary>A new folder that is deleted at the end of the test.</summary>
public sealed class TempFolder : IDisposable
{
    public string Path { get; } = Directory.CreateTempSubdirectory("letsdate-test-").FullName;

    public string PathOf(string name) => System.IO.Path.Combine(Path, name);

    public void Dispose()
    {
        // The pool keeps SQLite files open.
        Microsoft.Data.Sqlite.SqliteConnection.ClearAllPools();
        try
        {
            Directory.Delete(Path, recursive: true);
        }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException) // Windows says the second for a file that is still in use
        {
            // A folder that is left in the temp folder does not make a test fail.
        }
    }
}
