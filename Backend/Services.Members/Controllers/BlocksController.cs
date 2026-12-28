using CommonLibraries;
using LetsDate.Common;
using LetsDate.Common.Authorization;
using LetsDate.Common.Models.DTOs;
using LetsDate.Services.Members.Models.Blocks.DTOs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace LetsDate.Services.Members.Controllers;

/// <summary>Whom the reader has blocked. A block hides the two from each other, and nobody can write in their conversation any more.</summary>
[ApiController]
[Route("api/blocks")]
[Authorize(nameof(Permission.Public))]
public class BlocksController : ControllerBase
{
    /// <summary>One page of the members whom the reader has blocked, the last one first.</summary>
    [HttpGet]
    public Task<PaginationDTO<BlockedMemberDTO>> List([FromQuery] QueryPageDTO query, CancellationToken cancelToken) => throw Errors.NotBuiltYet();

    /// <summary>Blocks a member, who is not told. The reader's like of them is gone. Nothing changes when they are blocked already.</summary>
    /// <remarks>Errors: NotFound.</remarks>
    [HttpPost]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public Task<IActionResult> Block([FromBody] BlockMemberDTO block, CancellationToken cancelToken) => throw Errors.NotBuiltYet();

    /// <summary>Takes a block back. Nothing changes when there is none.</summary>
    [HttpPost("remove")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public Task<IActionResult> Remove([FromBody] BlockMemberDTO block, CancellationToken cancelToken) => throw Errors.NotBuiltYet();
}
