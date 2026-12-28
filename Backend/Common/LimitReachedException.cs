using CommonLibraries;
using Microsoft.AspNetCore.Http;

namespace LetsDate.Common;

/// <summary>Too much in a short time: status 429, and the header <c>Retry-After</c> tells the caller when to try again.</summary>
/// <param name="code">Which limit it is.</param>
/// <param name="message">The text for the caller.</param>
/// <param name="retryAfter">The time until the next try can succeed.</param>
public class LimitReachedException(ErrorCode code, string message, TimeSpan retryAfter)
    : AppException<ErrorCode>(code, message, StatusCodes.Status429TooManyRequests)
{
    /// <summary>The value of the header: whole seconds, rounded up, so that nobody comes back a moment too early.</summary>
    public int RetryAfterSeconds { get; } = Math.Max(1, (int)Math.Ceiling(retryAfter.TotalSeconds));
}
