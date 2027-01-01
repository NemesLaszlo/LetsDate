using System.IO.Compression;
using LetsDate.Common;
using LetsDate.Services.Members.Services.OwnData;

namespace LetsDate.Services.Safety.Services.OwnData;

/// <summary>The reports that the person sent, and never one about them. Not built yet.</summary>
internal sealed class OwnDataPart : IOwnDataPart
{
    public Task WriteAsync(ZipArchive zip, Guid accountId, CancellationToken cancelToken) => throw Errors.NotBuiltYet();
}
