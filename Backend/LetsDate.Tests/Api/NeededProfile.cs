namespace LetsDate.Tests.Api;

/// <summary>Which people an endpoint answers, besides their permission.</summary>
public enum NeededProfile
{
    /// <summary>Only active members.</summary>
    Active,

    /// <summary>Also suspended members.</summary>
    AlsoSuspended,

    /// <summary>Also people without a profile, such as the first administrator.</summary>
    None
}
