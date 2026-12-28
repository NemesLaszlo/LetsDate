using CommonLibraries;
using LetsDate.Common;
using LetsDate.Common.Authorization;
using LetsDate.Services.Safety.Models.Moderation.DTOs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace LetsDate.Services.Safety.Controllers;

/// <summary>
/// The members, for moderators. Themselves, and accounts that were given a permission, are out of reach for them: only administrators change
/// those.
/// </summary>
[ApiController]
[Route("api/moderation/members")]
[Authorize(nameof(Permission.Moderator))]
[AllowIncompleteProfile]
public class ModerationMembersController : ControllerBase
{
    /// <summary>One page of the members, by their display name.</summary>
    [HttpGet]
    public Task<PaginationDTO<ModerationMemberCardDTO>> List([FromQuery] QueryModerationMemberDTO query, CancellationToken cancelToken) =>
        throw Errors.NotBuiltYet();

    /// <summary>The profile of a member in every state, with all photos.</summary>
    /// <remarks>Errors: NotFound.</remarks>
    [HttpGet("{id:guid}")]
    public Task<ModerationMemberDTO> Get(Guid id, CancellationToken cancelToken) => throw Errors.NotBuiltYet();

    /// <summary>Empties what a member wrote about themselves, and sets the display name to <c>Member</c>.</summary>
    /// <remarks>Errors: Forbidden, NotFound.</remarks>
    [HttpPost("{id:guid}/clear-texts")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public Task<IActionResult> ClearTexts(Guid id, CancellationToken cancelToken) => throw Errors.NotBuiltYet();

    /// <summary>Suspends a member, or takes it back. A suspended member can sign in, read the reason, download their data and leave.</summary>
    /// <remarks>Errors: Forbidden, NotFound.</remarks>
    [HttpPut("{id:guid}/suspended")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public Task<IActionResult> SetSuspended(Guid id, [FromBody] SuspendMemberDTO suspension, CancellationToken cancelToken) => throw Errors.NotBuiltYet();
}
