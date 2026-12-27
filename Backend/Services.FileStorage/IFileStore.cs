namespace LetsDate.Services.FileStorage;

/// <summary>
/// Keeps files outside the database, in the store that the settings choose. It knows nothing about people: whoever calls it has
/// checked who may see or change the file.
/// </summary>
public interface IFileStore
{
    /// <summary>Stores a new file. A stored file never changes; to replace one, save another and delete the old one.</summary>
    /// <param name="folder">What kind of file it is, such as <c>photos</c>.</param>
    /// <param name="content">Read from its current position to its end.</param>
    /// <param name="cancelToken">Stops before the upload begins. The stores cannot stop in the middle.</param>
    /// <returns>The key to keep in the database.</returns>
    Task<string> SaveAsync(string folder, Stream content, CancellationToken cancelToken);

    /// <summary>Opens a file.</summary>
    /// <returns>The file, or null when there is none. Whoever gets it disposes the content.</returns>
    Task<StoredFile?> OpenAsync(string key, CancellationToken cancelToken);

    /// <summary>Deletes a file.</summary>
    /// <returns>False when there was none.</returns>
    Task<bool> DeleteAsync(string key, CancellationToken cancelToken);

    /// <summary>Asks the store something, and throws when it does not answer.</summary>
    Task CheckAsync(CancellationToken cancelToken);
}

/// <summary>A file that is open for reading.</summary>
/// <param name="Content">The content. Not every store can move back in it.</param>
/// <param name="Length">The size in bytes.</param>
public sealed record StoredFile(Stream Content, long Length);
