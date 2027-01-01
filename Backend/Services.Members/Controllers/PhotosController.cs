using LetsDate.Common;
using LetsDate.Common.Authorization;
using LetsDate.Services.Members.Models.Photos;
using LetsDate.Services.Members.Models.Photos.DTOs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace LetsDate.Services.Members.Controllers;

/// <summary>One's own photos, and the pictures of those that the reader can see.</summary>
[ApiController]
[Route("api/photos")]
[Authorize(nameof(Permission.Public))]
public class PhotosController : ControllerBase
{
    /// <summary>Adds a photo at the end of one's own. Until a moderator approves it, nobody else sees it.</summary>
    /// <remarks>Errors: PhotoLimitReached, FileTooLarge, NotAPicture, ServerBusy, FileStoreUnavailable.</remarks>
    [HttpPost]
    [Consumes("multipart/form-data")]
    [ProducesResponseType<PhotoDTO>(StatusCodes.Status201Created)]
    public Task<ActionResult<PhotoDTO>> Upload([FromForm] UploadPhotoDTO photo, CancellationToken cancelToken) => throw Errors.NotBuiltYet();

    /// <summary>Puts one's own photos in a new order. All of them have to be there.</summary>
    [HttpPut("order")]
    public Task<PhotoDTO[]> SetOrder([FromBody] OrderPhotosDTO order, CancellationToken cancelToken) => throw Errors.NotBuiltYet();

    /// <summary>Deletes one of one's own photos, also while the profile is suspended.</summary>
    /// <remarks>Errors: NotFound.</remarks>
    [HttpDelete("{id:guid}"), AllowSuspended]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public Task<IActionResult> Delete(Guid id, CancellationToken cancelToken) => throw Errors.NotBuiltYet();

    /// <summary>The picture itself: of an approved photo of a member whom the reader can see, or of any of one's own.</summary>
    /// <remarks>Errors: NotFound, FileStoreUnavailable.</remarks>
    [HttpGet("{id:guid}/{size}"), AllowSuspended]
    [ProducesResponseType<Stream>(StatusCodes.Status200OK, "image/webp")]
    public Task<IActionResult> GetFile(Guid id, PhotoSize size, CancellationToken cancelToken) => throw Errors.NotBuiltYet();
}
