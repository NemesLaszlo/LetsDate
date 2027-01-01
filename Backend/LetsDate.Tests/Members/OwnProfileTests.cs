using System.ComponentModel.DataAnnotations;
using CommonLibraries;
using LetsDate.Common;
using LetsDate.Common.Services.Transactions;
using LetsDate.Common.Settings;
using LetsDate.Services.Chat.Hubs;
using LetsDate.Services.Members.Models.Members;
using LetsDate.Services.Members.Models.Members.DTOs;
using LetsDate.Services.Members.Services.Members;
using LetsDate.Services.Members.Settings;
using LetsDate.Tests.Infrastructure;
using LetsDate.Tests.Tables;
using Microsoft.Extensions.DependencyInjection;

namespace LetsDate.Tests.Members;

/// <summary>What members do with their own profile, from the registration on.</summary>
[TestFixtureSource(typeof(TestEngines), nameof(TestEngines.All))]
public sealed class OwnProfileTests(InternalDbType type)
{
    private TwoServers _servers = null!;

    [OneTimeSetUp]
    public async Task Start() => _servers = await TwoServers.StartAsync(type);

    [OneTimeTearDown]
    public async Task Stop()
    {
        if (_servers != null)
            await _servers.DisposeAsync();
    }

    // The clock says December 28, 2026, 12:00 UTC. On islands in the Pacific it is December 29, and on others still the 27th.
    [TestCase("2008-12-29", "MemberTooYoung")]
    [TestCase("2008-12-28", "MemberTooYoung", Description = "18 today, but not everywhere")]
    [TestCase("2008-12-27", null)]
    [TestCase("1899-12-31", "InvalidInput")]
    [TestCase("1900-01-01", null)]
    public async Task Nobody_gets_in_before_18(string birthDate, string? error)
    {
        var person = await _servers.AddWithoutProfileAsync();
        AppException<ErrorCode>? refused = null;
        try
        {
            await createAsync(person.Id, newMember(birthDate));
        }
        catch (AppException<ErrorCode> e)
        {
            refused = e;
        }
        Assert.That(refused?.Error.ToString(), Is.EqualTo(error));
        Assert.That(await person.SendAsync("GET", "/api/members/me"), Is.EqualTo(error == null ? "200" : "403 ProfileIncomplete"));
    }

    [Test]
    public async Task A_new_profile_is_cleaned_and_a_second_form_changes_nothing()
    {
        var person = await _servers.AddWithoutProfileAsync();
        await createAsync(person.Id, newMember("1996-02-29", "  Ada \u00a0 L. "));
        await createAsync(person.Id, newMember("1980-01-01", "Somebody else"));
        var own = await person.GetAsync<OwnMemberDTO>("/api/members/me");
        Assert.That((own.KnownAs, own.City, own.Country, own.Gender, own.BirthDate, own.Age, own.CreatedAt),
            Is.EqualTo(("Ada L.", "Győr", Country.HU, Gender.Female, new DateOnly(1996, 2, 29), 30, _servers.Clock.Now.UtcDateTime)));
    }

    [Test]
    public async Task The_same_form_twice_at_the_same_moment()
    {
        for (var i = 0; i < 10; i++)
        {
            var person = await _servers.AddWithoutProfileAsync();
            await Task.WhenAll(Enumerable.Range(0, 4).Select(n => Task.Run(() => createAsync(person.Id, newMember("1996-02-29", $"Ada {n}"), n % 2))));
            Assert.That((await _servers.ReadAsync(person.Id)).KnownAs, Does.StartWith("Ada "));
        }
    }

    [Test]
    public async Task A_new_profile_goes_with_the_transaction_of_its_account()
    {
        var person = await _servers.AddWithoutProfileAsync();
        await _servers.UseAsync(async services =>
        {
            var transactions = services.GetRequiredService<ITransactionService>();
            Assert.That(() => transactions.RunAsync(async () =>
            {
                await services.GetRequiredService<IMemberService>().CreateAsync(person.Id, newMember("1996-02-29"), CancellationToken.None);
                throw new InvalidOperationException("the account fails later");
            }, CancellationToken.None), Throws.InvalidOperationException);
        });
        Assert.That(await person.SendAsync("GET", "/api/members/me"), Is.EqualTo("403 ProfileIncomplete"));
    }

    [TestCase(" ", "Győr")]
    [TestCase("Ada\nL.", "Győr")]
    [TestCase("Ada\0", "Győr")]
    [TestCase("Ada", "")]
    [TestCase("a name with more than fifty characters, which is too long", "Győr")]
    public void The_form_of_the_registration_is_checked(string knownAs, string city)
    {
        var input = new CreateMemberDTO { KnownAs = knownAs, City = city, BirthDate = new(1996, 2, 29), Gender = Gender.Female, Country = Country.HU };
        Assert.That(Validator.TryValidateObject(input, new(input), null, true), Is.False);
    }

    [Test]
    public async Task An_update_is_cleaned_and_answers_with_the_new_profile()
    {
        var ada = await _servers.AddAsync();
        var facts = new MemberFactsDTO
        {
            HeightCm = 170,
            Work = "  Night   nurse ",
            Education = Education.Master,
            LookingFor = LookingFor.LongTerm,
            Drinking = Habit.Never,
            Smoking = Habit.Often,
            Children = Children.WantSomeday,
            Pets = Pets.Both,
            Languages = [Language.hu, Language.en, Language.hu]
        };
        Assert.That(await saveAsync(ada, " Zsófi   K. ", " Bad   Ischl", " One\r\ntwo \n", facts), Is.EqualTo("200"));
        var own = await ada.GetAsync<OwnMemberDTO>("/api/members/me");
        Assert.That((own.KnownAs, own.City, own.Country, own.AboutMe), Is.EqualTo(("Zsófi K.", "Bad Ischl", Country.AT, "One\ntwo")));
        Assert.That((own.Facts.HeightCm, own.Facts.Work, own.Facts.Education, own.Facts.LookingFor, own.Facts.Drinking, own.Facts.Smoking),
            Is.EqualTo((170, "Night nurse", Education.Master, LookingFor.LongTerm, Habit.Never, Habit.Often)));
        Assert.That((own.Facts.Children, own.Facts.Pets), Is.EqualTo((Children.WantSomeday, Pets.Both)));
        Assert.That(own.Facts.Languages, Is.EqualTo(new[] { Language.hu, Language.en }));

        Assert.That(await saveAsync(ada, "Zsófi", "Bad Ischl", "", new() { Work = " ", Languages = [] }), Is.EqualTo("200"));
        var stored = await _servers.ReadAsync(ada.Id);
        Assert.That((stored.HeightCm, stored.Work, stored.Education, stored.LookingFor, stored.Drinking, stored.Smoking),
            Is.EqualTo(((int?)null, (string?)null, (Education?)null, (LookingFor?)null, (Habit?)null, (Habit?)null)));
        Assert.That((stored.Children, stored.Pets, stored.Languages, stored.AboutMe, stored.SearchName),
            Is.EqualTo(((Children?)null, (Pets?)null, (string?)null, "", "zsófi")));
    }

    [Test]
    public async Task A_part_that_is_off_is_in_no_answer_and_keeps_its_value()
    {
        var ada = await _servers.AddAsync();
        var facts = new MemberFactsDTO { HeightCm = 170, Work = "Baker", Pets = Pets.Cat, Languages = [Language.hu] };
        await saveAsync(ada, "Ada", "Graz", "", facts);
        var parts = Enum.GetValues<ProfilePart>().Select(p => ($"ProfileSettings:Parts:{p}", "false")).ToArray();
        await using (var server = _servers.StartAnother(parts))
        {
            var there = new Browser(ada.Id, TestLogin.SignIn(server.CreateClient(), ada.Id));
            Assert.That(await saveAsync(there, "Eve", "Graz", "", new() { HeightCm = 190, Work = "Spy" }), Is.EqualTo("200"));
            var shown = (await there.GetAsync<OwnMemberDTO>("/api/members/me")).Facts;
            Assert.That(typeof(MemberFactsDTO).GetProperties().Select(p => p.GetValue(shown)), Is.All.Null);
        }
        var own = await ada.GetAsync<OwnMemberDTO>("/api/members/me");
        Assert.That((own.KnownAs, own.Facts.HeightCm, own.Facts.Work, own.Facts.Pets), Is.EqualTo(("Eve", 170, "Baker", Pets.Cat)));
        Assert.That(own.Facts.Languages, Is.EqualTo(new[] { Language.hu }));
    }

    [Test]
    public async Task The_last_activity_is_written_every_few_minutes_and_only_for_oneself()
    {
        var start = _servers.Clock.Now;
        try
        {
            var member = TestRows.Member();
            member.LastActiveAt = start.UtcDateTime;
            var (ada, ben) = (await _servers.AddAsync(member), await _servers.AddAsync());

            _servers.Clock.Now = start.AddMinutes(5);
            await ada.ReadAsync("/api/members/me");
            Assert.That((await _servers.ReadAsync(ada.Id)).LastActiveAt, Is.EqualTo(start.UtcDateTime), "not yet");

            _servers.Clock.Now = start.AddMinutes(6);
            Assert.That(await ben.SendAsync("GET", $"/api/members/{ada.Id}"), Is.EqualTo("200"));
            await ben.ReadAsync("/api/members?country=Any&gender=Female&gender=Male");
            Assert.That((await _servers.ReadAsync(ada.Id)).LastActiveAt, Is.EqualTo(start.UtcDateTime), "somebody else looked");
            Assert.That((await _servers.ReadAsync(ben.Id)).LastActiveAt, Is.EqualTo(_servers.Clock.Now.UtcDateTime));

            await Task.WhenAll(Enumerable.Range(0, 6).Select(n => _servers.BrowserAt(n % 2, ada.Id).ReadAsync("/api/members/me")));
            Assert.That((await _servers.ReadAsync(ada.Id)).LastActiveAt, Is.EqualTo(_servers.Clock.Now.UtcDateTime));
        }
        finally
        {
            _servers.Clock.Now = start;
        }
    }

    [Test]
    public async Task A_call_of_the_hub_is_an_activity_too()
    {
        await using var server = _servers.StartAnother();
        var member = TestRows.Member();
        member.LastActiveAt = _servers.Clock.Now.UtcDateTime.AddHours(-1);
        await _servers.AddAsync(member);
        await using var page = await HubPage.OpenAsync(server, member.Id);
        await page.CallAsync(nameof(ChatHub.Sync), new { });
        Assert.That((await _servers.ReadAsync(member.Id)).LastActiveAt, Is.EqualTo(_servers.Clock.Now.UtcDateTime));
    }

    private Task createAsync(Guid accountId, CreateMemberDTO input, int server = 0) =>
        _servers.UseAsync(services => services.GetRequiredService<ITransactionService>().RunAsync(
            () => services.GetRequiredService<IMemberService>().CreateAsync(accountId, input, CancellationToken.None), CancellationToken.None), server);

    private static CreateMemberDTO newMember(string birthDate, string knownAs = "Ada") => new()
    {
        KnownAs = knownAs,
        BirthDate = DateOnly.ParseExact(birthDate, "yyyy-MM-dd"),
        Gender = Gender.Female,
        City = " Győr ",
        Country = Country.HU
    };

    private static async Task<string> saveAsync(Browser browser, string knownAs, string city, string aboutMe, MemberFactsDTO facts)
    {
        var revision = (await browser.GetAsync<OwnMemberDTO>("/api/members/me")).Revision;
        return await browser.SendAsync("PUT", "/api/members/me", new UpdateMemberDTO
        {
            Revision = revision,
            KnownAs = knownAs,
            City = city,
            Country = Country.AT,
            AboutMe = aboutMe,
            Facts = facts
        });
    }
}
