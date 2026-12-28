using LetsDate.Common;
using LetsDate.Common.Authorization;
using LetsDate.Services.Members.Models.Profile.DTOs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace LetsDate.Services.Members.Controllers;

/// <summary>The questions and interests, for those who edit them. Nothing is deleted, only switched off, because profiles point to it.</summary>
[ApiController]
[Route("api/admin")]
[Authorize(nameof(Permission.ProfileCatalogAdmin))]
[AllowIncompleteProfile]
public class AdminProfileCatalogController : ControllerBase
{
    /// <summary>All questions, in the order in which they were added.</summary>
    [HttpGet("questions")]
    public Task<AdminQuestionDTO[]> ListQuestions(CancellationToken cancelToken) => throw Errors.NotBuiltYet();

    /// <summary>Adds a question.</summary>
    [HttpPost("questions")]
    [ProducesResponseType<AdminQuestionDTO>(StatusCodes.Status201Created)]
    public Task<ActionResult<AdminQuestionDTO>> CreateQuestion([FromBody] SaveQuestionDTO question, CancellationToken cancelToken) => throw Errors.NotBuiltYet();

    /// <summary>Changes a question, or switches it on or off.</summary>
    /// <remarks>Errors: NotFound.</remarks>
    [HttpPut("questions/{id:guid}")]
    public Task<AdminQuestionDTO> UpdateQuestion(Guid id, [FromBody] SaveQuestionDTO question, CancellationToken cancelToken) => throw Errors.NotBuiltYet();

    /// <summary>All interests, in the order of the alphabet.</summary>
    [HttpGet("interests")]
    public Task<AdminInterestDTO[]> ListInterests(CancellationToken cancelToken) => throw Errors.NotBuiltYet();

    /// <summary>Adds an interest. A name that is there already is not valid.</summary>
    [HttpPost("interests")]
    [ProducesResponseType<AdminInterestDTO>(StatusCodes.Status201Created)]
    public Task<ActionResult<AdminInterestDTO>> CreateInterest([FromBody] SaveInterestDTO interest, CancellationToken cancelToken) => throw Errors.NotBuiltYet();

    /// <summary>Changes an interest, or switches it on or off. A name that is there already is not valid.</summary>
    /// <remarks>Errors: NotFound.</remarks>
    [HttpPut("interests/{id:guid}")]
    public Task<AdminInterestDTO> UpdateInterest(Guid id, [FromBody] SaveInterestDTO interest, CancellationToken cancelToken) => throw Errors.NotBuiltYet();
}
