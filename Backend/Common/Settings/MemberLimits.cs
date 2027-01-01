namespace LetsDate.Common.Settings;

/// <summary>The fixed limits of what members say about themselves, and of the search for them.</summary>
public static class MemberLimits
{
    /// <summary>The youngest age at the registration, and in a search.</summary>
    public const int MinAge = 18;

    /// <summary>The oldest age that a search takes.</summary>
    public const int MaxAge = 120;

    /// <summary>An earlier date of birth is a typing error.</summary>
    public static readonly DateOnly EarliestBirthDate = new(1900, 1, 1);

    public const int NameLength = 50;

    /// <summary>The column for the search. One character can become up to three when a text is brought into its usual form.</summary>
    public const int SearchNameLength = 3 * NameLength;

    public const int CityLength = 100;

    public const int AboutMeLength = 300;

    public const int WorkLength = 60;

    public const int MinHeightCm = 120;

    public const int MaxHeightCm = 230;

    public const int MaxLanguages = 5;

    /// <summary>The column of the languages, which are stored as codes with commas in between.</summary>
    public const int LanguagesLength = 60;

    public const int SuspendedReasonLength = 200;

    /// <summary>How many members a page of the list has when the caller does not say.</summary>
    public const int DefaultCount = 12;

    /// <summary>How many profiles Discover gives at a time when the caller does not say.</summary>
    public const int DefaultDiscoverCount = 5;

    public const int MaxDiscoverCount = 10;

    /// <summary>How exactly the application knows when a member was here last. A write for every request would be a lot for a green dot.</summary>
    public static readonly TimeSpan ActivityInterval = TimeSpan.FromMinutes(5);
}
