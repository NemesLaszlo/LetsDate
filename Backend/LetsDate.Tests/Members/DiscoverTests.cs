using LetsDate.Common.Settings;
using LetsDate.Services.Members.Models.Discover;
using LetsDate.Services.Members.Models.Members;
using LetsDate.Services.Members.Models.Members.DTOs;
using LetsDate.Services.Members.Settings;
using LetsDate.Tests.Infrastructure;
using LetsDate.Tests.Tables;
using Microsoft.EntityFrameworkCore;

namespace LetsDate.Tests.Members;

/// <summary>Whom Discover shows, whom it leaves out, and that a pass stays private.</summary>
[TestFixtureSource(typeof(TestEngines), nameof(TestEngines.All))]
public sealed class DiscoverTests(InternalDbType type)
{
    private TwoServers _servers = null!;
    private int _added;

    [OneTimeSetUp]
    public async Task Start() => _servers = await TwoServers.StartAsync(type);

    [OneTimeTearDown]
    public async Task Stop()
    {
        if (_servers != null)
            await _servers.DisposeAsync();
    }

    /// <summary>Each test has its own people. Nobody sees those of the test before.</summary>
    [SetUp]
    public async Task HideEverybody()
    {
        await using var db = _servers.Open();
        await db.Members.ExecuteUpdateAsync(m => m.SetProperty(x => x.State, MemberState.Suspended));
    }

    // Each case that hides Ben has a twin that is nearly the same and does not hide him.
    [TestCase("nothing", true)]
    [TestCase("he has no photo", false)]
    [TestCase("she likes him", false)]
    [TestCase("he likes her", true)]
    [TestCase("she passed him", false)]
    [TestCase("she passed him 30 days ago", true)]
    [TestCase("he passed her", true)]
    [TestCase("she blocked him", false)]
    [TestCase("he blocked her", false)]
    [TestCase("she blocked Emil", true)]
    [TestCase("he is suspended", false)]
    [TestCase("his account is disabled", false)]
    public async Task Who_is_shown(string change, bool isShown)
    {
        // Ben is in the middle, so a gap would show too.
        var emil = await addAsync("Emil");
        var ada = await addAsync("Ada", Gender.Female);
        var carl = await addAsync("Carl");
        var ben = await addAsync("Ben");
        var dan = await addAsync("Dan");
        await changeAsync(change, await _servers.ReadAsync(ada.Id), await _servers.ReadAsync(ben.Id), await _servers.ReadAsync(emil.Id));

        var shown = await nextAsync(ada, "?count=3");

        // Emil only takes the place that gets free.
        Assert.That(shown, Is.EqualTo(isShown ? new[] { dan.Id, ben.Id, carl.Id } : [dan.Id, carl.Id, emil.Id]));
    }

    [Test]
    public async Task Whoever_was_here_last_comes_first_and_the_filters_count()
    {
        var ada = await addAsync("Ada", Gender.Female);
        var men = new List<Guid>();
        for (var i = 0; i < 7; i++)
            men.Add((await addAsync($"Man {i}")).Id);
        men.Reverse();
        var fay = await addAsync("Fay", Gender.Female);
        var emil = await addAsync("Emil", country: Country.AT);

        Assert.That(await nextAsync(ada), Is.EqualTo(men.Take(5)), "without a number it is five");
        Assert.That(await nextAsync(ada, "?count=10"), Is.EqualTo(men), "fewer than asked for: there is nobody else");
        Assert.That(await nextAsync(ada, "?count=1&country=AT"), Is.EqualTo(new[] { emil.Id }));
        Assert.That(await nextAsync(ada, "?gender=Female"), Is.EqualTo(new[] { fay.Id }), "without herself");
        Assert.That(await nextAsync(ada, "?minAge=99"), Is.Empty);
    }

    [Test]
    public async Task A_profile_is_the_same_as_on_its_own_page()
    {
        var ada = await addAsync("Ada", Gender.Female);
        var ben = await addAsync("Ben");

        var page = await ada.ReadAsync($"/api/members/{ben.Id}");
        var profile = page["200 ".Length..];

        Assert.That(profile, Does.Contain("Ben"));
        Assert.That(await ada.ReadAsync("/api/discover"), Is.EqualTo($"200 [{profile}]"));
    }

    [Test]
    public async Task A_pass_counts_for_30_days_and_passing_again_starts_the_time_anew()
    {
        var ada = await addAsync("Ada", Gender.Female);
        var ben = await addAsync("Ben");
        var start = _servers.Clock.Now;
        try
        {
            Assert.That(await passAsync(ada, ben.Id), Is.EqualTo("204"));

            var second = start.AddDays(20);
            _servers.Clock.Now = second;
            Assert.That(await passAsync(ada, ben.Id), Is.EqualTo("204"));

            _servers.Clock.Now = second + DiscoverLimits.PassPeriod - TimeSpan.FromSeconds(1);
            Assert.That(await nextAsync(ada), Is.Empty);

            _servers.Clock.Now = second + DiscoverLimits.PassPeriod;
            Assert.That(await nextAsync(ada), Is.EqualTo(new[] { ben.Id }));
        }
        finally
        {
            _servers.Clock.Now = start;
        }
    }

    [Test]
    public async Task Undo_brings_back_the_person_who_is_named()
    {
        var ada = await addAsync("Ada", Gender.Female);
        var ben = await addAsync("Ben");
        var carl = await addAsync("Carl");
        Assert.That(await undoAsync(ada, ben.Id), Is.EqualTo("204"), "there is no pass");
        await passAsync(ada, ben.Id);
        await passAsync(ada, carl.Id);

        Assert.That(await undoAsync(ada, ben.Id), Is.EqualTo("204"));

        Assert.That(await nextAsync(ada), Is.EqualTo(new[] { ben.Id }), "and not the one who was passed last");
    }

    [Test]
    public async Task The_same_pass_from_two_tabs_is_one()
    {
        var ada = await addAsync("Ada", Gender.Female);
        var secondTab = _servers.BrowserAt(1, ada.Id);
        for (var round = 0; round < 50; round++)
        {
            var ben = await addAsync("Ben");

            var answers = await Task.WhenAll(passAsync(ada, ben.Id), passAsync(secondTab, ben.Id));

            Assert.That(answers, Is.All.EqualTo("204"), $"round {round}");
        }

        await using var db = _servers.Open();
        Assert.That(await db.MemberPasses.CountAsync(p => p.MemberId == ada.Id), Is.EqualTo(50));
    }

    [Test]
    public async Task Nobody_passes_themselves()
    {
        var ada = await addAsync("Ada", Gender.Female);

        Assert.That(await passAsync(ada, ada.Id), Is.EqualTo("404 NotFound"));
    }

    // Ben is passed by many, and Ada by him. No answer about them changes by one character.
    [Test]
    public async Task Nobody_finds_out_who_was_passed()
    {
        var ada = await addAsync("Ada", Gender.Female);
        var ben = await addAsync("Ben");
        var cleo = await addAsync("Cleo", Gender.Female);
        await addAsync("Dan");
        Assert.That(await likeAsync(cleo, ben.Id), Is.EqualTo("200"));
        Assert.That(await likeAsync(ben, ada.Id), Is.EqualTo("200"));
        var before = await everythingAsync(ada, ben, cleo);

        for (var i = 0; i < 20; i++)
        {
            var other = await addAsync($"Woman {i}", Gender.Female, Country.SE);
            Assert.That(await passAsync(other, ben.Id), Is.EqualTo("204"));
        }
        Assert.That(await passAsync(ben, ada.Id), Is.EqualTo("204"));

        Assert.That(await everythingAsync(ada, ben, cleo), Is.EqualTo(before));
    }

    /// <summary>What the three see of each other, and of themselves. It leaves out Ben's own Discover, which his passes are there for.</summary>
    private static async Task<string> everythingAsync(Browser ada, Browser ben, Browser cleo)
    {
        var answers = new List<string>();
        foreach (var reader in new[] { ada, ben, cleo })
        {
            foreach (var other in new[] { ada, ben, cleo })
                if (other != reader)
                    answers.Add(await reader.ReadAsync($"/api/members/{other.Id}"));

            foreach (var path in new[]
            {
                "members/me", "members", "members?count=1", "members?orderBy=Created", "likes", "likes?list=LikedBy", "likes?list=Mutual"
            })
                answers.Add(await reader.ReadAsync($"/api/{path}"));
        }

        answers.Add(await ada.ReadAsync("/api/discover"));
        answers.Add(await cleo.ReadAsync("/api/discover"));
        return string.Join('\n', answers);
    }

    private async Task changeAsync(string change, Member ada, Member ben, Member emil)
    {
        await using var db = _servers.Open();
        switch (change)
        {
            case "nothing":
                break;
            case "he has no photo":
                await db.Members.Where(m => m.Id == ben.Id).ExecuteUpdateAsync(m => m.SetProperty(x => x.MainPhotoId, (Guid?)null));
                break;
            case "he is suspended":
                await db.Members.Where(m => m.Id == ben.Id).ExecuteUpdateAsync(m => m.SetProperty(x => x.State, MemberState.Suspended));
                break;
            case "his account is disabled":
                // The query must have no parameters. Everybody with this name is of this class, and the others are hidden already.
                await TestAccounts.DisableAsync(db, db.Members.Where(m => m.KnownAs == "Ben").Select(m => m.Id));
                break;
            case "she likes him":
                db.Add(TestRows.Like(ada, ben));
                break;
            case "he likes her":
                db.Add(TestRows.Like(ben, ada));
                break;
            case "she passed him":
                db.Add(TestRows.Pass(ada, ben));
                break;
            case "she passed him 30 days ago":
                db.Add(new MemberPass { MemberId = ada.Id, TargetId = ben.Id, CreatedAt = TestRows.Now - DiscoverLimits.PassPeriod });
                break;
            case "he passed her":
                db.Add(TestRows.Pass(ben, ada));
                break;
            case "she blocked him":
                db.Add(TestRows.Block(ada, ben));
                break;
            case "he blocked her":
                db.Add(TestRows.Block(ben, ada));
                break;
            case "she blocked Emil":
                db.Add(TestRows.Block(ada, emil));
                break;
            default:
                throw new ArgumentOutOfRangeException(nameof(change), change, null);
        }
        await db.SaveChangesAsync();
    }

    /// <summary>Adds somebody with a photo. Whoever is added later was here later.</summary>
    private Task<Browser> addAsync(string name, Gender gender = Gender.Male, Country country = Country.HU)
    {
        _added++;
        var lastActiveAt = TestRows.Now.AddDays(-1).AddSeconds(_added);
        return _servers.AddAsync(new()
        {
            Id = Guid.CreateVersion7(),
            KnownAs = name,
            BirthDate = new(1990, 6, 15),
            Gender = gender,
            City = "Somewhere",
            Country = country,
            MainPhotoId = Guid.NewGuid(),
            CreatedAt = lastActiveAt,
            LastActiveAt = lastActiveAt
        });
    }

    private static async Task<Guid[]> nextAsync(Browser browser, string query = "")
    {
        var profiles = await browser.GetAsync<MemberDTO[]>($"/api/discover{query}");
        return [.. profiles.Select(m => m.Id)];
    }

    private static Task<string> likeAsync(Browser browser, Guid memberId) => browser.SendAsync("POST", "/api/likes", new { MemberId = memberId });

    private static Task<string> passAsync(Browser browser, Guid memberId) => browser.SendAsync("POST", "/api/discover/passes", new { MemberId = memberId });

    private static Task<string> undoAsync(Browser browser, Guid memberId) => browser.SendAsync("POST", "/api/discover/passes/undo", new { MemberId = memberId });
}
