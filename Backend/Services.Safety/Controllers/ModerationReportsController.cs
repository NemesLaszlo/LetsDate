using CommonLibraries;
using LetsDate.Common;
using LetsDate.Common.Authorization;
using LetsDate.Services.Chat.Models.Messages;
using LetsDate.Services.Safety.Models.Reports.DTOs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace LetsDate.Services.Safety.Controllers;

/// <summary>
/// The reports, for moderators. One that the reader has sent, or that is about the reader, is in no list and answers like one that does not
/// exist.
/// </summary>
[ApiController]
[Route("api/moderation/reports")]
[Authorize(nameof(Permission.Moderator))]
[AllowIncompleteProfile]
public class ModerationReportsController : ControllerBase
{
    /// <summary>One page of the reports, the oldest first.</summary>
    [HttpGet]
    public Task<PaginationDTO<ReportSummaryDTO>> List([FromQuery] QueryReportDTO query, CancellationToken cancelToken) => throw Errors.NotBuiltYet();

    /// <summary>One report, with the copy that it keeps.</summary>
    /// <remarks>Errors: NotFound.</remarks>
    [HttpGet("{id:guid}")]
    public Task<ReportDTO> Get(Guid id, CancellationToken cancelToken) => throw Errors.NotBuiltYet();

    /// <summary>The picture of the reported message, for as long as the message is there.</summary>
    /// <remarks>Errors: NotFound, FileStoreUnavailable.</remarks>
    [HttpGet("{id:guid}/picture/{size}")]
    [ProducesResponseType<Stream>(StatusCodes.Status200OK, "image/webp")]
    public Task<IActionResult> GetPicture(Guid id, PictureSize size, CancellationToken cancelToken) => throw Errors.NotBuiltYet();

    /// <summary>Closes a report and does what the decision says. Either both happen or neither.</summary>
    /// <remarks>Errors: Forbidden, NotFound, AlreadySettled.</remarks>
    [HttpPost("{id:guid}/close")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public Task<IActionResult> Close(Guid id, [FromBody] CloseReportDTO decision, CancellationToken cancelToken) => throw Errors.NotBuiltYet();
}
