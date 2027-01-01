using CommonLibraries;
using LetsDate.Common;
using LetsDate.Common.Authorization;
using LetsDate.Services.Chat.Models.Conversations.DTOs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LetsDate.Services.Chat.Controllers;

/// <summary>The conversations of the reader. A conversation of others answers like one that does not exist.</summary>
[ApiController]
[Route("api/conversations")]
[Authorize(nameof(Permission.Public))]
public class ConversationsController : ControllerBase
{
    /// <summary>One page of the conversations. Those without a message are left out.</summary>
    [HttpGet]
    public Task<PaginationDTO<ConversationDTO>> List([FromQuery] QueryConversationDTO query, CancellationToken cancelToken) => throw Errors.NotBuiltYet();

    /// <summary>The conversation with a member. If there is none, it begins now, and the other member learns of it with the first message.</summary>
    /// <remarks>Errors: NotFound.</remarks>
    [HttpPost]
    public Task<ConversationDTO> Open([FromBody] OpenConversationDTO conversation, CancellationToken cancelToken) => throw Errors.NotBuiltYet();

    /// <summary>One conversation.</summary>
    /// <remarks>Errors: NotFound.</remarks>
    [HttpGet("{id:guid}")]
    public Task<ConversationDTO> Get(Guid id, CancellationToken cancelToken) => throw Errors.NotBuiltYet();
}
