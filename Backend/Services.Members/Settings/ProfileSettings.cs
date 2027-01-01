namespace LetsDate.Services.Members.Settings;

/// <summary>
/// The section <c>ProfileSettings</c>. Read it through <c>IOptionsMonitor</c> each time it is needed: an administrator will be able to change
/// it while the application runs.
/// </summary>
public class ProfileSettings
{
    public const string Section = "ProfileSettings";

    /// <summary>Which optional parts a profile has.</summary>
    public ProfilePartSettings Parts { get; set; } = new();
}
