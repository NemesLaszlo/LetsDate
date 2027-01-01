namespace LetsDate.Services.Members.Settings;

/// <summary>The fixed limits of Discover.</summary>
public static class DiscoverLimits
{
    /// <summary>For how long Discover does not show a member again who was passed.</summary>
    public static readonly TimeSpan PassPeriod = TimeSpan.FromDays(30);
}
