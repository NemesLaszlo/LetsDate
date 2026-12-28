using CommonLibraries;
using LetsDate.Common;
using LetsDate.Common.Authorization;
using LetsDate.Services.Members.Models.Photos;
using LetsDate.Services.Members.Models.Photos.DTOs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace LetsDate.Services.Members.Controllers;

/// <summary>The approval of the photos. Nobody decides about their own, except administrators: a small site may have only one person.</summary>
[ApiController]
[Route("api/moderation/photos")]
[Authorize(nameof(Permission.PhotoModerator))]
[AllowIncompleteProfile]
public class ModerationPhotosController : ControllerBase
{
    /// <summary>One page of the photos in a state, the oldest first. The reader's own are left out.</summary>
    [HttpGet]
    public Task<PaginationDTO<ModerationPhotoDTO>> List([FromQuery] QueryPhotoDTO query, CancellationToken cancelToken) => throw Errors.NotBuiltYet();

    /// <summary>The picture itself, in every state but <c>Rejected</c>, whose pictures are gone.</summary>
    /// <remarks>Errors: NotFound, FileStoreUnavailable.</remarks>
    [HttpGet("{id:guid}/{size}")]
    [ProducesResponseType<Stream>(StatusCodes.Status200OK, "image/webp")]
    public Task<IActionResult> GetFile(Guid id, PhotoSize size, CancellationToken cancelToken) => throw Errors.NotBuiltYet();

    /// <summary>Shows a photo to everybody. Nothing changes when it is approved already.</summary>
    /// <remarks>Errors: Forbidden, NotFound, AlreadySettled.</remarks>
    [HttpPost("{id:guid}/approve")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public Task<IActionResult> Approve(Guid id, CancellationToken cancelToken) => throw Errors.NotBuiltYet();

    /// <summary>Rejects a photo that waits, or one that was approved. Its pictures are gone for good. Nothing changes when it is rejected already.</summary>
    /// <remarks>Errors: Forbidden, NotFound.</remarks>
    [HttpPost("{id:guid}/reject")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public Task<IActionResult> Reject(Guid id, [FromBody] RejectPhotoDTO rejection, CancellationToken cancelToken) => throw Errors.NotBuiltYet();
}
