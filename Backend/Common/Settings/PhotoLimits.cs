namespace LetsDate.Common.Settings;

/// <summary>The fixed limits of photos.</summary>
public static class PhotoLimits
{
    public const int RejectReasonLength = 200;

    /// <summary>When somebody can try again whose picture found no free place on the server.</summary>
    public static readonly TimeSpan RetryAfter = TimeSpan.FromSeconds(5);
}
