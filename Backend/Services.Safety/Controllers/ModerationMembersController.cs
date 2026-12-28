using CommonLibraries;
using LetsDate.Common.Authorization;
using LetsDate.Services.Members.Services.Members;
using LetsDate.Services.Safety.Models.Moderation.DTOs;
using LetsDate.Services.Safety.Services.Moderation;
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
public class ModerationMembersController(IModerationMemberService members, IMemberModerationService moderation) : ControllerBase
{
    /// <summary>One page of the members, by their display name.</summary>
    [HttpGet]
    public Task<PaginationDTO<ModerationMemberCardDTO>> List([FromQuery] QueryModerationMemberDTO query, CancellationToken cancelToken) =>
        members.ListAsync(query, cancelToken);

    /// <summary>The profile of a member in every state, with all photos.</summary>
    /// <remarks>Errors: NotFound.</remarks>
    [HttpGet("{id:guid}")]
    public Task<ModerationMemberDTO> Get(Guid id, CancellationToken cancelToken) => members.GetAsync(id, User.GetAccountId(), cancelToken);

    /// <summary>Empties what a member wrote about themselves, and sets the display name to <c>Member</c>.</summary>
    /// <remarks>Errors: Forbidden, NotFound.</remarks>
    [HttpPost("{id:guid}/clear-texts")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> ClearTexts(Guid id, CancellationToken cancelToken)
    {
        await moderation.ClearTextsAsync(id, Moderator.From(User), cancelToken);
        return NoContent();
    }

    /// <summary>Suspends a member, or takes it back. A suspended member can sign in, read the reason, download their data and leave.</summary>
    /// <remarks>Errors: Forbidden, NotFound.</remarks>
    [HttpPut("{id:guid}/suspended")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> SetSuspended(Guid id, [FromBody] SuspendMemberDTO suspension, CancellationToken cancelToken)
    {
        await (suspension.Suspended
            ? moderation.SuspendAsync(id, suspension.Reason!, Moderator.From(User), cancelToken) // checked: there is no suspension without one
            : moderation.ReinstateAsync(id, Moderator.From(User), cancelToken));
        return NoContent();
    }
}
