using LetsDate.Common;
using LetsDate.Common.Authorization;
using LetsDate.Services.Safety.Models.Reports.DTOs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace LetsDate.Services.Safety.Controllers;

/// <summary>Reports of the members.</summary>
[ApiController]
[Route("api/reports")]
[Authorize(nameof(Permission.Public))]
public class ReportsController : ControllerBase
{
    /// <summary>
    /// Reports a member, a photo or a message. 200 instead of 201: the reader has reported it before, and this is the id of that report. The
    /// answer does not tell whether somebody has looked at it.
    /// </summary>
    /// <remarks>Errors: NotFound, RateLimited.</remarks>
    [HttpPost]
    [ProducesResponseType<ReportIdDTO>(StatusCodes.Status200OK)]
    [ProducesResponseType<ReportIdDTO>(StatusCodes.Status201Created)]
    public Task<ActionResult<ReportIdDTO>> Create([FromBody] CreateReportDTO report, CancellationToken cancelToken) => throw Errors.NotBuiltYet();
}
