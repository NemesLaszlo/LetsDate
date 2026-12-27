using System.Text.RegularExpressions;
using Cloud.File.Storage.Manager.Common;
using Microsoft.Extensions.Logging;

namespace LetsDate.Services.FileStorage;

/// <summary>Any of the stores of Cloud.File.Storage.Manager.</summary>
internal partial class FileStore(ICloudFileStorageManager files, ILogger<FileStore> log) : IFileStore
{
    public Task<string> SaveAsync(string folder, Stream content, CancellationToken cancelToken) =>
        SaveAsync(folder, $"{Guid.CreateVersion7():N}", content, cancelToken);

    public async Task<string> SaveAsync(string folder, string name, Stream content, CancellationToken cancelToken)
    {
        cancelToken.ThrowIfCancellationRequested();
        checkParts(folder, nameof(folder));
        if (!partPattern().IsMatch(name))
            throw new ArgumentException($"\"{name}\" is not a name for a file.", nameof(name));
        var key = $"{folder}/{name}";
        try
        {
            await files.UpdateFileAsync(key, UpdateFileMode.Overwrite, new KeptOpenStream(content));
            return key;
        }
        catch (Exception)
        {
            await deleteRestAsync(key);
            throw;
        }
    }

    public async Task<StoredFile?> OpenAsync(string key, CancellationToken cancelToken)
    {
        cancelToken.ThrowIfCancellationRequested();
        var info = await files.GetFileInfoAsync(key);
        if (!info.Exists || info.IsDirectory)
            return null;
        try
        {
            return new StoredFile(await files.ReadFileAsync(key), info.Length);
        }
        catch (Exception)
        {
            // Deleted in between? Each store has its own exception for it.
            if ((await files.GetFileInfoAsync(key)).Exists)
                throw;
            return null;
        }
    }

    public Task<bool> DeleteAsync(string key, CancellationToken cancelToken)
    {
        cancelToken.ThrowIfCancellationRequested();
        return files.DeleteAsync(key);
    }

    public Task<bool> DeleteFolderAsync(string folder, CancellationToken cancelToken)
    {
        cancelToken.ThrowIfCancellationRequested();
        checkParts(folder, nameof(folder));
        return files.DeleteAsync(folder);
    }

    // The name does not matter: a store that cannot be reached, or refuses the login, throws.
    public virtual Task CheckAsync(CancellationToken cancelToken) => files.GetFileInfoAsync("health-check").WaitAsync(cancelToken);

    // The stores drop empty parts, so "photos/" with a missing id behind it would be all photos.
    private static void checkParts(string folder, string parameter)
    {
        if (!folder.Split('/').All(part => partPattern().IsMatch(part)))
            throw new ArgumentException($"\"{folder}\" is not a folder for files.", parameter);
    }

    // What every store takes, and what cannot leave the folder.
    [GeneratedRegex(@"^[A-Za-z0-9_-]+(\.[A-Za-z0-9_-]+)*\z")]
    private static partial Regex partPattern();

    // Some stores keep the part that arrived before the error.
    private async Task deleteRestAsync(string key)
    {
        try
        {
            await files.DeleteAsync(key);
        }
        catch (Exception ex)
        {
            log.LogWarning(ex, "The upload {Key} failed, and its rest could not be deleted. A part that nothing uses may stay in the file store. "
                + "Delete it there when the store answers again", key);
        }
    }
}

/// <summary>A folder. Asking for a missing file succeeds in a missing folder too, so its check looks at the folder.</summary>
internal sealed class FolderFileStore(ICloudFileStorageManager files, string folder, ILogger<FileStore> log) : FileStore(files, log)
{
    public override Task CheckAsync(CancellationToken cancelToken) => Task.Run(() =>
    {
        // For example a network share that is not mounted.
        if (!Directory.Exists(folder))
            throw new DirectoryNotFoundException($"The folder for the files does not exist: {folder}");
    }, cancelToken).WaitAsync(cancelToken);
}
