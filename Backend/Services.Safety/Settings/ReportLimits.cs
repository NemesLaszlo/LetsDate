namespace LetsDate.Services.Safety.Settings;

/// <summary>The fixed limits of reports.</summary>
public static class ReportLimits
{
    public const int TextLength = 500;

    /// <summary>How many new reports a member can send in 24 hours.</summary>
    public const int MaxPerDay = 20;

    /// <summary>What moderators type to find a member.</summary>
    public const int SearchLength = 50;
}
