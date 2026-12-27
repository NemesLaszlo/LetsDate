namespace LetsDate.Services.FileStorage;

/// <summary>
/// Keeps files outside the database, in the store that the settings choose. It knows nothing about people: whoever calls it has
/// checked who may see or change the file.
/// </summary>
public interface IFileStore
{
    /// <summary>Stores a new file. A stored file never changes; to replace one, save another and delete the old one.</summary>
    /// <param name="folder">What kind of file it is, such as <c>photos</c>.</param>
    /// <param name="content">Read from its current position to its end. It stays open.</param>
    /// <param name="cancelToken">Stops before the upload begins. The stores cannot stop in the middle.</param>
    /// <returns>The key to keep in the database.</returns>
    Task<string> SaveAsync(string folder, Stream content, CancellationToken cancelToken);

    /// <summary>
    /// Stores a new file under a name that the caller chooses, for example one for each size of a photo. Use each name once, because
    /// browsers keep a file by its key. Saving again is for an upload that failed.
    /// </summary>
    /// <param name="folder">Such as <c>photos/5f0c</c>. Files that have to go together get a folder of their own.</param>
    /// <param name="name">Letters, digits, <c>-</c> and <c>_</c>, with single dots in between, such as <c>small.webp</c>.</param>
    /// <param name="content">Read from its current position to its end. It stays open.</param>
    /// <param name="cancelToken">Stops before the upload begins. The stores cannot stop in the middle.</param>
    /// <returns>The key: folder and name.</returns>
    /// <exception cref="ArgumentException">The folder or the name has other characters.</exception>
    Task<string> SaveAsync(string folder, string name, Stream content, CancellationToken cancelToken);

    /// <summary>Opens a file.</summary>
    /// <returns>The file, or null when there is none. Whoever gets it disposes the content.</returns>
    Task<StoredFile?> OpenAsync(string key, CancellationToken cancelToken);

    /// <summary>Deletes a file.</summary>
    /// <returns>False when there was none.</returns>
    Task<bool> DeleteAsync(string key, CancellationToken cancelToken);

    /// <summary>
    /// Deletes a folder with everything in it. When it fails, a part may be gone already; call it again then.
    /// </summary>
    /// <returns>False when there was nothing.</returns>
    /// <exception cref="ArgumentException">The folder is empty or has an empty part, as in <c>photos/</c>.</exception>
    Task<bool> DeleteFolderAsync(string folder, CancellationToken cancelToken);

    /// <summary>Asks the store something, and throws when it does not answer.</summary>
    Task CheckAsync(CancellationToken cancelToken);
}

/// <summary>A file that is open for reading.</summary>
/// <param name="Content">The content. Not every store can move back in it.</param>
/// <param name="Length">The size in bytes.</param>
public sealed record StoredFile(Stream Content, long Length);
