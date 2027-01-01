using LetsDate.Common;
using LetsDate.Common.Authorization;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace LetsDate.Services.Members.Controllers;

/// <summary>What LetsDate knows about the signed-in person.</summary>
[ApiController]
[Route("api/members/me")]
[Authorize(nameof(Permission.Public))]
[AllowIncompleteProfile]
public class OwnDataController : ControllerBase
{
    /// <summary>A ZIP file with everything that the person has entered. Without a profile it is only about the account.</summary>
    [HttpGet("export")]
    [ProducesResponseType<Stream>(StatusCodes.Status200OK, "application/zip")]
    public Task<IActionResult> Export(CancellationToken cancelToken) => throw Errors.NotBuiltYet();
}
