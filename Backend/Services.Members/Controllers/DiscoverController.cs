using LetsDate.Common;
using LetsDate.Common.Authorization;
using LetsDate.Services.Members.Models.Discover.DTOs;
using LetsDate.Services.Members.Models.Members.DTOs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace LetsDate.Services.Members.Controllers;

/// <summary>Members one at a time, to like or to pass. Nobody ever learns that they were passed.</summary>
[ApiController]
[Route("api/discover")]
[Authorize(nameof(Permission.Public))]
public class DiscoverController : ControllerBase
{
    /// <summary>
    /// The next profiles. Only people with an approved photo, and nobody whom the reader likes or has passed in the last 30 days.
    /// </summary>
    [HttpGet]
    public Task<MemberDTO[]> List([FromQuery] QueryDiscoverDTO query, CancellationToken cancelToken) => throw Errors.NotBuiltYet();

    /// <summary>Does not show a member again for 30 days. Passing them again starts the time anew.</summary>
    /// <remarks>Errors: NotFound.</remarks>
    [HttpPost("passes")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public Task<IActionResult> Pass([FromBody] PassMemberDTO pass, CancellationToken cancelToken) => throw Errors.NotBuiltYet();

    /// <summary>Takes a pass back. Nothing changes when there is none.</summary>
    [HttpPost("passes/undo")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public Task<IActionResult> UndoPass([FromBody] PassMemberDTO pass, CancellationToken cancelToken) => throw Errors.NotBuiltYet();
}
