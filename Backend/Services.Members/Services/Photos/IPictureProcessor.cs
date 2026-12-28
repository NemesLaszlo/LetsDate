namespace LetsDate.Services.Members.Services.Photos;

/// <summary>
/// Turns a file that somebody sent into the pictures that are stored. Nothing is stored that did not go through here, also no picture of the
/// chat: the result is drawn anew, so it holds no place, no camera and nothing that hides in a file.
/// </summary>
public interface IPictureProcessor
{
    /// <param name="memberId">Who sent it. Only one picture of a member is worked on at a time.</param>
    /// <param name="content">A JPEG, PNG or WebP file. Its content decides, not its name.</param>
    /// <param name="use">Where it will be shown.</param>
    /// <param name="cancelToken">Stops the work.</param>
    /// <exception cref="CommonLibraries.AppException">
    /// <c>NotAPicture</c>, <c>InvalidInput</c> for too many pixels and for a profile photo that is not square, or <c>ServerBusy</c> when too
    /// many others are waiting.
    /// </exception>
    Task<ProcessedPicture> ProcessAsync(Guid memberId, Stream content, PictureUse use, CancellationToken cancelToken);
}
