using Cloud.File.Storage.Manager.Common;
using Microsoft.Extensions.Logging;

namespace LetsDate.Services.FileStorage.Services;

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
