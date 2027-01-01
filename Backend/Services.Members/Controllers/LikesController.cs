using CommonLibraries;
using LetsDate.Common.Authorization;
using LetsDate.Services.Members.Models.Likes.DTOs;
using LetsDate.Services.Members.Services.Likes;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace LetsDate.Services.Members.Controllers;

/// <summary>Who likes whom.</summary>
[ApiController]
[Route("api/likes")]
[Authorize(nameof(Permission.Public))]
public class LikesController(ILikeService likes) : ControllerBase
{
    /// <summary>One page of the members whom the reader likes, who like the reader, or both.</summary>
    [HttpGet]
    public Task<PaginationDTO<LikedMemberDTO>> List([FromQuery] QueryLikeDTO query, CancellationToken cancelToken) =>
        likes.ListAsync(User.GetAccountId(), query, cancelToken);

    /// <summary>Likes a member. Nothing changes when the reader does already.</summary>
    /// <remarks>Errors: NotFound.</remarks>
    [HttpPost]
    public Task<LikeDTO> Like([FromBody] LikeMemberDTO like, CancellationToken cancelToken) =>
        likes.LikeAsync(User.GetAccountId(), like.MemberId, cancelToken);

    /// <summary>Takes a like back. Nothing changes when there is none.</summary>
    [HttpPost("remove")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Remove([FromBody] LikeMemberDTO like, CancellationToken cancelToken)
    {
        await likes.RemoveAsync(User.GetAccountId(), like.MemberId, cancelToken);
        return NoContent();
    }
}
