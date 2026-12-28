using CommonLibraries;
using LetsDate.Common.Authorization;
using LetsDate.Services.Members.Models.Members.DTOs;
using LetsDate.Services.Members.Models.Profile.DTOs;
using LetsDate.Services.Members.Services.Members;
using LetsDate.Services.Members.Services.Profile;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LetsDate.Services.Members.Controllers;

/// <summary>The members, and one's own profile.</summary>
[ApiController]
[Route("api/members")]
[Authorize(nameof(Permission.Public))]
public class MembersController(IMemberService members, IProfileChoiceService choices) : ControllerBase
{
    /// <summary>One page of the members whom the reader can see and who fit the filter.</summary>
    [HttpGet]
    public Task<PaginationDTO<MemberCardDTO>> List([FromQuery] QueryMemberDTO query, CancellationToken cancelToken) =>
        members.ListAsync(User.GetAccountId(), query, cancelToken);

    /// <summary>The profile of a member.</summary>
    /// <remarks>Errors: NotFound.</remarks>
    [HttpGet("{id:guid}")]
    public Task<MemberDTO> Get(Guid id, CancellationToken cancelToken) => members.GetAsync(id, User.GetAccountId(), cancelToken);

    /// <summary>One's own profile, also while it is suspended.</summary>
    [HttpGet("me"), AllowSuspended]
    public Task<OwnMemberDTO> GetOwn(CancellationToken cancelToken) => members.GetOwnAsync(User.GetAccountId(), cancelToken);

    /// <summary>Changes one's own profile. Answers, interests and photos have addresses of their own.</summary>
    /// <remarks>Errors: ProfileChanged.</remarks>
    [HttpPut("me")]
    public Task<OwnMemberDTO> UpdateOwn([FromBody] UpdateMemberDTO member, CancellationToken cancelToken) =>
        members.UpdateOwnAsync(User.GetAccountId(), member, cancelToken);

    /// <summary>Replaces all answers of one's own profile.</summary>
    /// <remarks>Errors: ProfileChanged.</remarks>
    [HttpPut("me/answers")]
    public Task<OwnMemberDTO> SetAnswers([FromBody] SetAnswersDTO answers, CancellationToken cancelToken) =>
        choices.SetAnswersAsync(User.GetAccountId(), answers, cancelToken);

    /// <summary>Replaces all interests of one's own profile.</summary>
    [HttpPut("me/interests")]
    public Task<OwnMemberDTO> SetInterests([FromBody] SetInterestsDTO interests, CancellationToken cancelToken) =>
        choices.SetInterestsAsync(User.GetAccountId(), interests, cancelToken);
}
