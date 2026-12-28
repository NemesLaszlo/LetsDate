using LetsDate.Common;
using LetsDate.Common.Authorization;
using LetsDate.Services.Safety.Models.Moderation.DTOs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LetsDate.Services.Safety.Controllers;

/// <summary>What waits for the moderators.</summary>
[ApiController]
[Route("api/moderation")]
[Authorize(nameof(Permission.PhotoModerator))]
[AllowIncompleteProfile]
public class ModerationController : ControllerBase
{
    /// <summary>The numbers in the menu. People who only approve photos get no number of reports.</summary>
    [HttpGet("summary")]
    public Task<ModerationSummaryDTO> GetSummary(CancellationToken cancelToken) => throw Errors.NotBuiltYet();
}
