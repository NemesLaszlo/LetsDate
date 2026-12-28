using CommonLibraries;
using LetsDate.Common;
using LetsDate.Common.Authorization;
using LetsDate.Services.Members.Models.Members.DTOs;
using LetsDate.Services.Members.Models.Profile.DTOs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LetsDate.Services.Members.Controllers;

/// <summary>The members, and one's own profile.</summary>
[ApiController]
[Route("api/members")]
[Authorize(nameof(Permission.Public))]
public class MembersController : ControllerBase
{
    /// <summary>One page of the members whom the reader can see and who fit the filter.</summary>
    [HttpGet]
    public Task<PaginationDTO<MemberCardDTO>> List([FromQuery] QueryMemberDTO query, CancellationToken cancelToken) => throw Errors.NotBuiltYet();

    /// <summary>The profile of a member.</summary>
    /// <remarks>Errors: NotFound.</remarks>
    [HttpGet("{id:guid}")]
    public Task<MemberDTO> Get(Guid id, CancellationToken cancelToken) => throw Errors.NotBuiltYet();

    /// <summary>One's own profile, also while it is suspended.</summary>
    [HttpGet("me"), AllowSuspended]
    public Task<OwnMemberDTO> GetOwn(CancellationToken cancelToken) => throw Errors.NotBuiltYet();

    /// <summary>Changes one's own profile. Answers, interests and photos have addresses of their own.</summary>
    [HttpPut("me")]
    public Task<OwnMemberDTO> UpdateOwn([FromBody] UpdateMemberDTO member, CancellationToken cancelToken) => throw Errors.NotBuiltYet();

    /// <summary>Replaces all answers of one's own profile.</summary>
    [HttpPut("me/answers")]
    public Task<OwnMemberDTO> SetAnswers([FromBody] SetAnswersDTO answers, CancellationToken cancelToken) => throw Errors.NotBuiltYet();

    /// <summary>Replaces all interests of one's own profile.</summary>
    [HttpPut("me/interests")]
    public Task<OwnMemberDTO> SetInterests([FromBody] SetInterestsDTO interests, CancellationToken cancelToken) => throw Errors.NotBuiltYet();
}
