namespace LetsDate.Common.Settings;

/// <summary>The fixed limits of what members say about themselves.</summary>
public static class MemberLimits
{
    public const int NameLength = 50;

    public const int CityLength = 100;

    public const int AboutMeLength = 300;

    public const int WorkLength = 60;

    /// <summary>The column of the languages, which are stored as codes with commas in between.</summary>
    public const int LanguagesLength = 60;

    public const int SuspendedReasonLength = 200;
}
