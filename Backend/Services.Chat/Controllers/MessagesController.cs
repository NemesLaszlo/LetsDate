using LetsDate.Common;
using LetsDate.Common.Authorization;
using LetsDate.Services.Chat.Models.Messages;
using LetsDate.Services.Chat.Models.Messages.DTOs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace LetsDate.Services.Chat.Controllers;

/// <summary>The messages of a conversation, for its two members. Browsers use the hub first, and this when they have no connection.</summary>
[ApiController]
[Route("api/conversations/{id:guid}")]
[Authorize(nameof(Permission.Public))]
public class MessagesController : ControllerBase
{
    /// <summary>Messages after a number, before one, or the newest. Also while the conversation is closed.</summary>
    /// <remarks>Errors: NotFound.</remarks>
    [HttpGet("messages")]
    public Task<MessagesPageDTO> List(Guid id, [FromQuery] QueryMessageDTO query, CancellationToken cancelToken) => throw Errors.NotBuiltYet();

    /// <summary>Sends a text. When it is sent again with the same <c>clientMessageId</c>, the answer has the message that is there already.</summary>
    /// <remarks>Errors: NotFound, ConversationClosed, ChatNotAllowed, RateLimited, DailyLimitReached.</remarks>
    [HttpPost("messages")]
    public Task<MessageAckDTO> Send(Guid id, [FromBody] SendMessageDTO message, CancellationToken cancelToken) => throw Errors.NotBuiltYet();

    /// <summary>Sends a picture, perhaps with a text below it.</summary>
    /// <remarks>
    /// Errors: NotFound, ConversationClosed, ChatNotAllowed, RateLimited, DailyLimitReached, FileTooLarge, NotAPicture, ServerBusy,
    /// FileStoreUnavailable.
    /// </remarks>
    [HttpPost("pictures")]
    [Consumes("multipart/form-data")]
    public Task<MessageAckDTO> SendPicture(Guid id, [FromForm] SendPictureDTO picture, CancellationToken cancelToken) => throw Errors.NotBuiltYet();

    /// <summary>The picture of a message, also while the conversation is closed.</summary>
    /// <remarks>Errors: NotFound, FileStoreUnavailable.</remarks>
    [HttpGet("messages/{messageId:guid}/picture/{size}")]
    [ProducesResponseType<Stream>(StatusCodes.Status200OK, "image/webp")]
    public Task<IActionResult> GetPicture(Guid id, Guid messageId, PictureSize size, CancellationToken cancelToken) => throw Errors.NotBuiltYet();

    /// <summary>A browser of the reader has all messages up to a number.</summary>
    /// <remarks>Errors: NotFound.</remarks>
    [HttpPut("delivered")]
    public Task<DeliveredMarkDTO> MarkDelivered(Guid id, [FromBody] MarkDTO mark, CancellationToken cancelToken) => throw Errors.NotBuiltYet();

    /// <summary>The reader has seen all messages up to a number.</summary>
    /// <remarks>Errors: NotFound.</remarks>
    [HttpPut("read")]
    public Task<ReadMarkDTO> MarkRead(Guid id, [FromBody] MarkDTO mark, CancellationToken cancelToken) => throw Errors.NotBuiltYet();

    /// <summary>Deletes a message for the reader only. Nothing changes when it is deleted already.</summary>
    /// <remarks>Errors: NotFound.</remarks>
    [HttpDelete("messages/{messageId:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public Task<IActionResult> Delete(Guid id, Guid messageId, CancellationToken cancelToken) => throw Errors.NotBuiltYet();
}
