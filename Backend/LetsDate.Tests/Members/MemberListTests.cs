using System.Text.RegularExpressions;
using CommonLibraries;
using LetsDate.Common.Settings;
using LetsDate.Database;
using LetsDate.Services.Members.Models.Blocks;
using LetsDate.Services.Members.Models.Members;
using LetsDate.Services.Members.Models.Members.DTOs;
using LetsDate.Services.Members.Models.Profile;
using LetsDate.Tests.Infrastructure;
using LetsDate.Tests.Tables;
using Microsoft.EntityFrameworkCore;

namespace LetsDate.Tests.Members;

/// <summary>Whom the list has for each filter, and in which order. Ada, a woman in Hungary, looks for the others.</summary>
[TestFixtureSource(typeof(TestEngines), nameof(TestEngines.All))]
public sealed class MemberListTests(InternalDbType type)
{
    private readonly Dictionary<Guid, string> _names = [];
    private TwoServers _servers = null!;
    private Browser _ada = null!;
    private Interest[] _interests = null!;

    [OneTimeSetUp]
    public async Task Fill()
    {
        _servers = await TwoServers.StartAsync(type);
        _ada = await _servers.AddAsync(member("Ada", Gender.Female, Country.HU, 1996, 0, 0));
        await using (var db = _servers.Open())
            _interests = await db.Interests.OrderBy(i => i.Id).Take(3).ToArrayAsync();

        // The later in the list, the longer ago they were here, and the shorter ago they came.
        await addAsync("Ben", Gender.Male, Country.HU, 1990, 1, 9, LookingFor.LongTerm, 0, 1);
        await addAsync("Carl", Gender.Male, Country.HU, 2000, 2, 8, LookingFor.Friendship, 1);
        await addAsync("Dan", Gender.Male, Country.HU, 1970, 3, 7);
        await addAsync("Emil", Gender.Male, Country.AT, 1990, 4, 6, LookingFor.LongTerm, 2);
        await addAsync("Fay", Gender.Female, Country.HU, 1990, 5, 5, LookingFor.LongTerm, 0);
        await addAsync("Gina", Gender.Female, Country.AT, 2000, 6, 4);
    }

    [OneTimeTearDown]
    public async Task Stop()
    {
        if (_servers != null)
            await _servers.DisposeAsync();
    }

    [TestCase("", "Ben Carl Dan", Description = "the own country and the other gender")]
    [TestCase("country=HU", "Ben Carl Dan")]
    [TestCase("country=AT", "Emil")]
    [TestCase("country=FR", "")]
    [TestCase("country=Any", "Ben Carl Dan Emil")]
    [TestCase("gender=Female", "Fay")]
    [TestCase("gender=Female&gender=Male", "Ben Carl Dan Fay")]
    [TestCase("country=Any&gender=Female&gender=Male", "Ben Carl Dan Emil Fay Gina")]
    [TestCase("country=Any&lookingFor=LongTerm", "Ben Emil")]
    [TestCase("interests={0}", "Ben")]
    [TestCase("interests={1}", "Ben Carl")]
    [TestCase("interests={0}&interests={1}&interests={2}&country=Any", "Ben Carl Emil", Description = "any of them, and nobody twice")]
    [TestCase("minAge=30", "Ben Dan")]
    [TestCase("maxAge=40", "Ben Carl")]
    [TestCase("minAge=30&maxAge=40&interests={1}&lookingFor=LongTerm", "Ben")]
    [TestCase("country=Any&gender=Female&gender=Male&orderBy=Created", "Gina Fay Emil Dan Carl Ben")]
    [TestCase("country=Any&gender=Female&gender=Male&count=2&offset=3", "Emil Fay", 6)]
    [TestCase("country=Any&gender=Female&gender=Male&orderBy=Created&count=4&offset=4", "Carl Ben", 6)]
    [TestCase("offset=100", "", 3)]
    public async Task The_filters_and_the_order(string query, string expected, int? total = null)
    {
        var page = await listAsync(_ada, string.Format(query, [.. _interests.Select(i => (object)i.Id)]));
        Assert.That(string.Join(' ', page.Items.Select(m => _names[m.Id])), Is.EqualTo(expected));
        Assert.That(page.TotalItemCount, Is.EqualTo(total ?? page.Items.Count()));
    }

    [Test]
    public async Task A_man_sees_women_without_asking()
    {
        var ben = _servers.BrowserAt(1, _names.Single(n => n.Value == "Ben").Key);
        Assert.That((await listAsync(ben, "")).Items.Select(m => m.KnownAs), Is.EqualTo(new[] { "Ada", "Fay" }));
    }

    // It is December 28, 2026.
    [TestCase(35, false)]
    [TestCase(36, true)]
    [TestCase(37, false)]
    public async Task An_age_is_the_one_on_the_card(int age, bool isFound)
    {
        var page = await listAsync(_ada, $"minAge={age}&maxAge={age}");
        Assert.That(page.Items.Select(m => (m.KnownAs, m.Age)), Is.EqualTo(isFound ? new[] { ("Ben", 36) } : []));
    }

    [Test]
    public async Task Members_with_the_same_time_are_on_one_page_only()
    {
        for (var i = 0; i < 5; i++)
            await _servers.AddAsync(member($"Twin {i}", Gender.Male, Country.SE, 1990, 50, 50));
        foreach (var order in new[] { "LastActive", "Created" })
        {
            var seen = new List<Guid>();
            for (var offset = 0; offset < 5; offset++)
                seen.Add((await listAsync(_ada, $"country=SE&count=1&offset={offset}&orderBy={order}")).Items.Single().Id);
            Assert.That(seen, Is.Unique, order);
        }
        // The other tests do not expect them.
        await changeAsync(db => db.Members.Where(m => m.Country == Country.SE).ExecuteUpdateAsync(m => m.SetProperty(x => x.State, MemberState.Suspended)));
    }

    [Test]
    public async Task A_filter_for_a_part_that_is_off_is_ignored()
    {
        await using var server = _servers.StartAnother(("ProfileSettings:Parts:LookingFor", "false"));
        var ada = new Browser(_ada.Id, TestLogin.SignIn(server.CreateClient(), _ada.Id));
        Assert.That((await listAsync(ada, "lookingFor=LongTerm")).TotalItemCount, Is.EqualTo(3));
    }

    // Whoever is missing because of a block is missing in the same way as somebody whom nobody sees. Ben, Carl and Dan are around the others, so a gap
    // between them would show too.
    [Test]
    public async Task Nobody_finds_out_who_blocked_them()
    {
        var hidden = member("Hidden", Gender.Male, Country.HU, 1990, 2, 8, seconds: 30);
        await _servers.AddAsync(hidden);
        var before = await everythingAsync(hidden.Id);
        Assert.That(before, Does.Contain("Hidden"));

        await changeAsync(db => db.Members.Where(m => m.Id == hidden.Id).ExecuteUpdateAsync(m => m.SetProperty(x => x.State, MemberState.Suspended)));
        var suspended = await everythingAsync(hidden.Id);
        await changeAsync(db => db.Members.Where(m => m.Id == hidden.Id).ExecuteUpdateAsync(m => m.SetProperty(x => x.State, MemberState.Active)));
        Assert.That(await everythingAsync(hidden.Id), Is.EqualTo(before));

        await changeAsync(db =>
        {
            db.Add(new MemberBlock { BlockerId = hidden.Id, BlockedId = _ada.Id, CreatedAt = TestRows.Now });
            return db.SaveChangesAsync();
        });
        Assert.That(await everythingAsync(hidden.Id), Is.EqualTo(suspended), "blocked by the other one");
        await changeAsync(db => db.MemberBlocks.ExecuteDeleteAsync());

        await changeAsync(db => TestAccounts.DisableAsync(db, db.Members.Where(m => m.KnownAs == "Hidden").Select(m => m.Id)));
        Assert.That(await everythingAsync(hidden.Id), Is.EqualTo(suspended), "the account is disabled");
        Assert.That(withoutRequestId(await _ada.ReadAsync($"/api/members/{hidden.Id}")),
            Is.EqualTo(withoutRequestId(await _ada.ReadAsync($"/api/members/{Guid.NewGuid()}"))), "and like somebody who does not exist");
    }

    // The number, all pages of every size in both orders, and the profile itself.
    private async Task<string> everythingAsync(Guid id)
    {
        var all = new List<string>();
        foreach (var order in new[] { "LastActive", "Created" })
            foreach (var (count, offset) in new[] { (12, 0), (1, 0), (1, 1), (1, 2), (1, 3), (2, 0), (2, 2) })
                all.Add(await _ada.ReadAsync($"/api/members?orderBy={order}&count={count}&offset={offset}"));
        all.Add(withoutRequestId(await _ada.ReadAsync($"/api/members/{id}")));
        return string.Join('\n', all);
    }

    private static string withoutRequestId(string body) => Regex.Replace(body, "\"requestId\":\"[^\"]*\"", "");

    private static Task<PaginationDTO<MemberCardDTO>> listAsync(Browser browser, string query) => browser.GetAsync<PaginationDTO<MemberCardDTO>>($"/api/members?{query}");

    private async Task changeAsync(Func<AppDb, Task> change)
    {
        await using var db = _servers.Open();
        await change(db);
    }

    private async Task addAsync(string name, Gender gender, Country country, int born, int activeDaysAgo, int createdDaysAgo, LookingFor? lookingFor = null,
        params int[] interests)
    {
        var added = member(name, gender, country, born, activeDaysAgo, createdDaysAgo);
        added.LookingFor = lookingFor;
        _names[added.Id] = name;
        await _servers.AddAsync(added);
        await changeAsync(db =>
        {
            db.AddRange(interests.Select(i => new MemberInterest { MemberId = added.Id, InterestId = _interests[i].Id }));
            return db.SaveChangesAsync();
        });
    }

    private static Member member(string name, Gender gender, Country country, int born, int activeDaysAgo, int createdDaysAgo, int seconds = 0) => new()
    {
        Id = Guid.CreateVersion7(),
        KnownAs = name,
        BirthDate = new(born, 6, 15),
        Gender = gender,
        City = "Somewhere",
        Country = country,
        LastActiveAt = TestRows.Now.AddDays(-activeDaysAgo).AddSeconds(-seconds),
        CreatedAt = TestRows.Now.AddDays(-createdDaysAgo).AddSeconds(seconds)
    };
}
