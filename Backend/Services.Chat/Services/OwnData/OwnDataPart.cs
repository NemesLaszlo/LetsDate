using System.IO.Compression;
using LetsDate.Common;
using LetsDate.Services.Members.Services.OwnData;

namespace LetsDate.Services.Chat.Services.OwnData;

/// <summary>The messages and pictures that the person sent and still sees. Not built yet.</summary>
internal sealed class OwnDataPart : IOwnDataPart
{
    public Task WriteAsync(ZipArchive zip, Guid accountId, CancellationToken cancelToken) => throw Errors.NotBuiltYet();
}
