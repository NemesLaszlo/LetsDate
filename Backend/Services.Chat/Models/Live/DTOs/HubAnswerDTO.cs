using LetsDate.Common;

namespace LetsDate.Services.Chat.Models.Live.DTOs;

/// <summary>What a method of the hub answers. When it brings something back, that is in the field <c>data</c>, which is null after an error.</summary>
public class HubAnswerDTO
{
    /// <summary>False: nothing was done, and <c>error</c> says why.</summary>
    public required bool Ok { get; init; }

    /// <summary>The same codes as those of the endpoints. Null when all went well.</summary>
    public ErrorCode? Error { get; init; }

    /// <summary>When to try again. Only for an error that goes away by itself.</summary>
    public int? RetryAfterSeconds { get; init; }
}
