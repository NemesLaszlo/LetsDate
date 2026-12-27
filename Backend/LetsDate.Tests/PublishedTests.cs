using LetsDate.Tests.Infrastructure;

namespace LetsDate.Tests;

/// <summary>The published application, which has a template of its settings and is often started from another folder.</summary>
public class PublishedTests
{
    private const string Ready = "The application is ready";

    private readonly TempFolder _published = new();

    [OneTimeSetUp]
    public async Task Publish()
    {
#if DEBUG
        const string configuration = "Debug";
#else
        const string configuration = "Release";
#endif
        // --no-build: the tests have built it already. A build server would stay and hold the output open, and the test would wait for its end.
        var (exitCode, output) = await TestProgram.RunAsync(TestFolders.Backend,
            ["publish", "LetsDate", "--no-build", "--disable-build-servers", "-c", configuration, "-o", _published.Path]);
        Assert.That(exitCode, Is.Zero, output);
    }

    [OneTimeTearDown]
    public void Delete() => _published.Dispose();

    [Test]
    public async Task Started_twice_from_another_folder_it_keeps_its_settings_and_its_data()
    {
        var settings = await File.ReadAllTextAsync(_published.PathOf("appsettings.json"));
        using var elsewhere = new TempFolder();
        for (var start = 0; start < 2; start++)
        {
            var (_, output) = await TestProgram.RunAsync(elsewhere.Path,
                [_published.PathOf("LetsDate.dll"), "--HttpSettings:Urls:0=http://127.0.0.1:0"], until: Ready);
            Assert.That(output, Does.Contain(Ready));
            Assert.That(output, Does.Contain(
                $"Settings: {_published.PathOf("appsettings.json")}, data folder: {_published.PathOf("data")}, database: Sqlite"));
        }
        Assert.That(File.Exists(_published.PathOf("data/letsdate.db")));
        Assert.That(Directory.GetFileSystemEntries(elsewhere.Path), Is.Empty);
        Assert.That(await File.ReadAllTextAsync(_published.PathOf("appsettings.json")), Is.EqualTo(settings));
        Assert.That(Directory.GetFiles(_published.Path, "*.backup.*"), Is.Empty);
    }

    [Test]
    public async Task A_content_root_that_is_named_counts()
    {
        using var chosen = new TempFolder();
        var (_, output) = await TestProgram.RunAsync(_published.Path,
            [_published.PathOf("LetsDate.dll"), $"--contentRoot={chosen.Path}", "--HttpSettings:Urls:0=http://127.0.0.1:0"], until: Ready);
        Assert.That(output, Does.Contain($"Settings: no appsettings.json in {chosen.Path}").And.Contain($"data folder: {chosen.PathOf("data")}"));
    }
}
