using LetsDate.Common.Settings;
using NUnit.Framework.Internal;

namespace LetsDate.Tests.Infrastructure;

/// <summary>
/// Runs a class of tests on every engine: <c>[TestFixtureSource(typeof(TestEngines), nameof(TestEngines.All))]</c>. SQLite always runs. The
/// others have the category <c>Live</c> and one with their name, so that one of them can run at a time.
/// </summary>
public static class TestEngines
{
    public static IEnumerable<TestFixtureData> All => Enum.GetValues<InternalDbType>().Select(type =>
    {
        var engine = new TestFixtureData(type);
        if (type != InternalDbType.Sqlite)
        {
            engine.Properties.Add(PropertyNames.Category, "Live");
            engine.Properties.Add(PropertyNames.Category, $"{type}");
        }
        return engine;
    });
}
