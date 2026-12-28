using System.IO.Compression;
using LetsDate.Common;

namespace LetsDate.Services.Members.Services.OwnData;

/// <summary>The account, the profile, the photos, and whom the person likes, passed and blocked. Not built yet.</summary>
internal sealed class OwnDataPart : IOwnDataPart
{
    public Task WriteAsync(ZipArchive zip, Guid accountId, CancellationToken cancelToken) => throw Errors.NotBuiltYet();
}
