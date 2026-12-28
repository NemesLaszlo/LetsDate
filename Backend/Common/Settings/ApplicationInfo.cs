namespace LetsDate.Common.Settings;

/// <summary>What the pages and the mails call the application, and where their links lead.</summary>
public static class ApplicationInfo
{
    public const string Name = "LetsDate";

    /// <summary>The address of the logo. Null: the frontend shows the one it brings.</summary>
    public const string? LogoUrl = null;

    /// <summary>Null, like the two below: there is no such page, and nothing links to it.</summary>
    public const string? PrivacyUrl = null;

    public const string? TermsUrl = null;

    public const string? ContactUrl = null;
}
