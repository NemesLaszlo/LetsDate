using LetsDate.Services.Members.Models.Profile;
using Microsoft.EntityFrameworkCore.Migrations;

namespace LetsDate.Database;

/// <summary>The questions and interests that a new installation has. The migration "Features" of each engine inserts them.</summary>
/// <remarks>
/// Do not change these lists after a release: installations have run the migration, and administrators may have changed the rows since. A new
/// question comes with a migration of its own.
/// </remarks>
internal static class ShippedProfileCatalog
{
    public static readonly string[] Questions =
    [
        "A small thing that made my week",
        "How I like to spend a day off",
        "A place I would go back to tomorrow",
        "Something I am learning right now",
        "A dish I cook well",
        "Something an older person taught me",
        "What friends ask me for help with",
        "A book, movie or show I can talk about for an hour",
        "Something I changed my mind about",
        "A sound or smell that feels like home",
        "A habit I am glad I started",
        "My kind of free evening",
        "A trip I still want to take",
        "Something that always makes me laugh",
        "A moment when I feel most like myself",
        "Something I am good at that people do not expect",
        "A song I never skip",
        "A good first meeting, the way I see it",
        "Something I want to try this year",
        "Early bird or night owl, and what that looks like"
    ];

    public static readonly string[] Interests =
    [
        "Astronomy", "Baking", "Board games", "Camping", "Cats", "Chess", "Climbing", "Coffee", "Cooking", "Crafts", "Cycling", "Dancing", "Dogs",
        "Drawing and painting", "Gardening", "Hiking", "Languages", "Live music", "Movies", "Museums", "Photography", "Playing an instrument",
        "Podcasts", "Puzzles", "Reading", "Road trips", "Running", "Singing", "Skiing", "Swimming", "Team sports", "Technology", "Theater", "Travel",
        "Trying new restaurants", "TV series", "Video games", "Volunteering", "Writing", "Yoga"
    ];

    private static readonly DateTime firstCreatedAt = new(2026, 12, 28, 0, 0, 0, DateTimeKind.Utc);

    /// <summary>The same id in every installation, so that a later migration can find the row.</summary>
    public static Guid QuestionId(int index) => new($"01980000-0000-7000-8000-0001{index + 1:x8}");

    /// <inheritdoc cref="QuestionId"/>
    public static Guid InterestId(int index) => new($"01980000-0000-7000-8000-0002{index + 1:x8}");

    public static void Insert(MigrationBuilder migration)
    {
        for (var i = 0; i < Questions.Length; i++)
            // A second apart, because this time gives the order on the pages.
            migration.InsertData("Questions", ["Id", "Text", "Enabled", "CreatedAt"], [QuestionId(i), Questions[i], true, firstCreatedAt.AddSeconds(i)]);
        for (var i = 0; i < Interests.Length; i++)
            migration.InsertData("Interests", ["Id", "Name", "NameKey", "Enabled"], [InterestId(i), Interests[i], Interest.KeyOf(Interests[i]), true]);
    }
}
