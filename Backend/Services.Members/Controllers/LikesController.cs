using CommonLibraries;
using LetsDate.Common;
using LetsDate.Common.Authorization;
using LetsDate.Services.Members.Models.Likes.DTOs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace LetsDate.Services.Members.Controllers;

/// <summary>Who likes whom.</summary>
[ApiController]
[Route("api/likes")]
[Authorize(nameof(Permission.Public))]
public class LikesController : ControllerBase
{
    /// <summary>One page of the members whom the reader likes, who like the reader, or both.</summary>
    [HttpGet]
    public Task<PaginationDTO<LikedMemberDTO>> List([FromQuery] QueryLikeDTO query, CancellationToken cancelToken) => throw Errors.NotBuiltYet();

    /// <summary>Likes a member. Nothing changes when the reader does already.</summary>
    /// <remarks>Errors: NotFound.</remarks>
    [HttpPost]
    public Task<LikeDTO> Like([FromBody] LikeMemberDTO like, CancellationToken cancelToken) => throw Errors.NotBuiltYet();

    /// <summary>Takes a like back. Nothing changes when there is none.</summary>
    [HttpPost("remove")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public Task<IActionResult> Remove([FromBody] LikeMemberDTO like, CancellationToken cancelToken) => throw Errors.NotBuiltYet();
}
