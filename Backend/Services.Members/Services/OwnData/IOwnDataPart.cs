using System.IO.Compression;

namespace LetsDate.Services.Members.Services.OwnData;

/// <summary>What one feature adds to the file with which people download their own data. Each feature with data of members has one.</summary>
public interface IOwnDataPart
{
    /// <summary>
    /// Adds what the person entered and did. Of other people it adds only the display name next to that: no message, picture, user name,
    /// email address or id.
    /// </summary>
    /// <param name="zip">The file. It goes to the browser while it is written.</param>
    /// <param name="accountId">The person. There may be no profile.</param>
    /// <param name="cancelToken">Stops the work.</param>
    Task WriteAsync(ZipArchive zip, Guid accountId, CancellationToken cancelToken);
}
