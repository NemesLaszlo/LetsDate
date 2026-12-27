using LetsDate.Common;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Net.Http.Headers;

namespace LetsDate.Services.FileStorage;

public static class FileResults
{
    /// <summary>
    /// Sends a stored file through the application, whatever store it is in. Check first that the caller may see it. The browser
    /// keeps the file but asks again each time, so that check runs for every view and a file is gone as soon as it should be.
    /// </summary>
    /// <param name="controller">The controller that answers.</param>
    /// <param name="files">The store.</param>
    /// <param name="key">What <see cref="IFileStore.SaveAsync"/> returned.</param>
    /// <param name="contentType">The type that the application found out itself, never the one that the uploader named.</param>
    /// <param name="cancelToken">The end of the request.</param>
    public static async Task<IActionResult> SendFileAsync(this ControllerBase controller, IFileStore files, string key,
        string contentType, CancellationToken cancelToken)
    {
        // A file never changes, so its name also names its content.
        var tag = new EntityTagHeaderValue($"\"{key[(key.LastIndexOf('/') + 1)..]}\"");
        var response = controller.Response;
        response.Headers.CacheControl = "private, no-cache";
        if (controller.Request.GetTypedHeaders().IfNoneMatch.Any(t => t.Compare(tag, useStrongComparison: false)))
        {
            response.GetTypedHeaders().ETag = tag;
            return controller.StatusCode(StatusCodes.Status304NotModified);
        }
        var file = await files.OpenAsync(key, cancelToken) ?? throw Errors.NotFound("There is no such file.");
        if (!file.Content.CanSeek)
            response.ContentLength = file.Length;
        return new FileStreamResult(file.Content, contentType) { EntityTag = tag };
    }
}
