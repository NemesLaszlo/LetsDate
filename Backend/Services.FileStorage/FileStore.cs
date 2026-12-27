using Cloud.File.Storage.Manager.Common;
using Microsoft.Extensions.Logging;

namespace LetsDate.Services.FileStorage;

/// <summary>Any of the stores of Cloud.File.Storage.Manager.</summary>
internal class FileStore(ICloudFileStorageManager files, ILogger<FileStore> log) : IFileStore
{
    public async Task<string> SaveAsync(string folder, Stream content, CancellationToken cancelToken)
    {
        cancelToken.ThrowIfCancellationRequested();
        var key = $"{folder}/{Guid.CreateVersion7():N}";
        try
        {
            await files.UpdateFileAsync(key, UpdateFileMode.Overwrite, content);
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

    // The name does not matter: a store that cannot be reached, or refuses the login, throws.
    public virtual Task CheckAsync(CancellationToken cancelToken) => files.GetFileInfoAsync("health-check").WaitAsync(cancelToken);

    // Some stores keep the part that arrived before the error.
    private async Task deleteRestAsync(string key)
    {
        try
        {
            await files.DeleteAsync(key);
        }
        catch (Exception ex)
        {
            log.LogWarning(ex, "The rest of the failed upload {Key} could not be deleted", key);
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
