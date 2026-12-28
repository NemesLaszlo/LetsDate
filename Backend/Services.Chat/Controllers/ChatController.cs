using LetsDate.Common;
using LetsDate.Common.Authorization;
using LetsDate.Services.Chat.Models.Live.DTOs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LetsDate.Services.Chat.Controllers;

/// <summary>The state of the chat, for browsers without a connection to the hub.</summary>
[ApiController]
[Route("api/chat")]
[Authorize(nameof(Permission.Public))]
public class ChatController : ControllerBase
{
    /// <summary>All unread messages, the newest conversations, and what is new in the open one.</summary>
    [HttpGet("sync")]
    public Task<SyncDTO> Sync([FromQuery] QuerySyncDTO query, CancellationToken cancelToken) => throw Errors.NotBuiltYet();
}
