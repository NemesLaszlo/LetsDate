using System.Net.Http.Json;
using System.Text.Json;
using LetsDate.Common.Authorization;
using LetsDate.Common.Settings;
using LetsDate.Services.Members.Models.Members;
using LetsDate.Services.Members.Models.Members.DTOs;
using LetsDate.Services.Members.Models.Profile.DTOs;
using LetsDate.Tests.Infrastructure;

namespace LetsDate.Tests.Members;

/// <summary>The answers and interests of a member, and what an administrator does with the lists meanwhile.</summary>
[TestFixtureSource(typeof(TestEngines), nameof(TestEngines.All))]
public sealed class ProfileChoiceTests(InternalDbType type)
{
    private const int Races = 100;

    private TwoServers _servers = null!;
    private Browser _administrator = null!;

    [OneTimeSetUp]
    public async Task Start()
    {
        _servers = await TwoServers.StartAsync(type);
        _administrator = await _servers.AddWithoutProfileAsync(Permission.ProfileCatalogAdmin);
    }

    [OneTimeTearDown]
    public async Task Stop()
    {
        if (_servers != null)
            await _servers.DisposeAsync();
    }

    [Test]
    public async Task Two_tabs_that_swap_answers_leave_all_three()
    {
        var (one, other) = await twoTabsAsync();
        var ids = await questionsAsync(3);
        var swapped = new[] { ids[1], ids[0], ids[2] };
        for (var i = 0; i < Races; i++)
        {
            Assert.That(await Task.WhenAll(answerAsync(one, ids), answerAsync(other, swapped)), Is.All.EqualTo("200"), $"round {i}");
            Assert.That((await ownAsync(one)).Answers.Select(a => a.QuestionId), Is.EqualTo(ids).Or.EqualTo(swapped), $"round {i}");
        }
    }

    [Test]
    public async Task Two_tabs_with_five_interests_each_leave_five()
    {
        var (one, other) = await twoTabsAsync();
        var ids = await interestsAsync(10);
        for (var i = 0; i < Races; i++)
        {
            Assert.That(await Task.WhenAll(chooseAsync(one, ids[..5]), chooseAsync(other, ids[5..])), Is.All.EqualTo("200"), $"round {i}");
            Assert.That((await ownAsync(one)).Interests.Select(x => x.Id), Is.EquivalentTo(ids[..5]).Or.EquivalentTo(ids[5..]), $"round {i}");
        }
    }

    [Test]
    public async Task Answers_are_replaced_in_the_order_that_was_sent()
    {
        var ada = await _servers.AddAsync();
        var ids = await questionsAsync(4);
        await answerAsync(ada, ids[2], ids[0]);
        Assert.That(await answerAsync(ada, ids[3], ids[2]), Is.EqualTo("200"));
        var answers = (await ownAsync(ada)).Answers;
        Assert.That(answers.Select(a => a.QuestionId), Is.EqualTo(new[] { ids[3], ids[2] }));
        Assert.That(answers.Select(a => a.Answer), Is.All.EqualTo("The night train."), "without the white space around it");
        Assert.That(await answerAsync(ada), Is.EqualTo("200"));
        Assert.That((await ownAsync(ada)).Answers, Is.Empty);
    }

    [Test]
    public async Task What_cannot_be_chosen_is_refused_and_nothing_changes()
    {
        var ada = await _servers.AddAsync();
        var (questions, interests) = (await questionsAsync(4), await interestsAsync(6));
        await answerAsync(ada, questions[0]);
        await chooseAsync(ada, interests[0]);
        Assert.That(await answerAsync(ada, questions), Is.EqualTo("400 InvalidInput"), "a fourth answer");
        Assert.That(await answerAsync(ada, questions[1], questions[1]), Is.EqualTo("400 InvalidInput"), "a question twice");
        Assert.That(await answerAsync(ada, questions[1], Guid.NewGuid()), Is.EqualTo("400 InvalidInput"), "a question that is not there");
        Assert.That(await chooseAsync(ada, interests), Is.EqualTo("400 InvalidInput"), "a sixth interest");
        Assert.That(await chooseAsync(ada, interests[1], Guid.NewGuid()), Is.EqualTo("400 InvalidInput"), "an interest that is not there");
        var own = await ownAsync(ada);
        Assert.That(own.Answers.Single().QuestionId, Is.EqualTo(questions[0]));
        Assert.That(own.Interests.Single().Id, Is.EqualTo(interests[0]));
        Assert.That(await chooseAsync(ada, interests[1], interests[1]), Is.EqualTo("200"), "the same twice is once");
        Assert.That((await ownAsync(ada)).Interests.Single().Id, Is.EqualTo(interests[1]));
    }

    [Test]
    public async Task An_answer_keeps_the_question_as_it_was()
    {
        var (ada, ben) = (await _servers.AddAsync(), await _servers.AddAsync());
        var id = await createAsync("questions", new { Text = " What  makes you laugh? ", Enabled = true });
        Assert.That(await answerAsync(ada, id), Is.EqualTo("200"));

        Assert.That(await _administrator.SendAsync("PUT", $"/api/admin/questions/{id}", new { Text = "What makes you angry?", Enabled = true }), Is.EqualTo("200"));
        await expectAsync(ada, "What makes you laugh?");
        Assert.That(await answerAsync(ada, id), Is.EqualTo("200"), "saved again");
        await expectAsync(ada, "What makes you laugh?");
        await answerAsync(ben, id);
        await expectAsync(ben, "What makes you angry?");

        Assert.That(await _administrator.SendAsync("PUT", $"/api/admin/questions/{id}", new { Text = "What makes you sad?", Enabled = false }), Is.EqualTo("200"));
        Assert.That(await answerAsync(ada, id), Is.EqualTo("200"), "switched off, and still one's own");
        await expectAsync(ada, "What makes you laugh?");
        Assert.That(await answerAsync(ada), Is.EqualTo("200"));
        Assert.That(await answerAsync(ada, id), Is.EqualTo("400 InvalidInput"), "given up, and then it cannot be chosen anew");

        async Task expectAsync(Browser browser, string text) => Assert.That((await ownAsync(browser)).Answers.Single().Question, Is.EqualTo(text));
    }

    [Test]
    public async Task An_interest_that_is_switched_off_stays_with_those_who_have_it()
    {
        var (ada, ben) = (await _servers.AddAsync(), await _servers.AddAsync());
        var id = await createAsync("interests", new { Name = "Kites", Enabled = true });
        var other = (await interestsAsync(1))[0];
        Assert.That(await chooseAsync(ada, id), Is.EqualTo("200"));
        Assert.That(await _administrator.SendAsync("PUT", $"/api/admin/interests/{id}", new { Name = "Big kites", Enabled = false }), Is.EqualTo("200"));
        Assert.That(await chooseAsync(ada, id, other), Is.EqualTo("200"));
        Assert.That((await ownAsync(ada)).Interests.Select(i => i.Name), Does.Contain("Big kites"), "a new name shows everywhere");
        Assert.That(await chooseAsync(ben, id), Is.EqualTo("400 InvalidInput"));
    }

    [Test]
    public async Task The_catalog_has_only_what_is_switched_on()
    {
        var (first, second) = (await createAsync("questions", new { Text = "First?", Enabled = true }), await createAsync("questions", new { Text = "Second?", Enabled = false }));
        var (shown, hidden) = (await createAsync("interests", new { Name = "Äpfel", Enabled = true }), await createAsync("interests", new { Name = "Zebras", Enabled = false }));
        var everything = await _administrator.GetAsync<AdminQuestionDTO[]>("/api/admin/questions");
        Assert.That(everything.Select(q => q.Id), Does.Contain(first).And.Contain(second));
        Assert.That(everything[0].Text, Is.EqualTo("A small thing that made my week"), "the order in which they were added");
        Assert.That((await _administrator.GetAsync<AdminInterestDTO[]>("/api/admin/interests")).Select(i => i.Id), Does.Contain(hidden));

        await using var server = _servers.StartAnother(("ProfileSettings:Parts:Pets", "false"), ("ProfileSettings:Parts:Height", "false"));
        var ada = await _servers.AddAsync();
        var catalog = await new Browser(ada.Id, TestLogin.SignIn(server.CreateClient(), ada.Id)).GetAsync<ProfileCatalogDTO>("/api/profile-catalog");
        Assert.That(catalog.Questions.Select(q => q.Id), Does.Contain(first).And.Not.Contain(second));
        var names = catalog.Interests.Select(i => i.Name).ToList();
        Assert.That(names, Does.Contain("Äpfel").And.Not.Contain("Zebras"));
        Assert.That(names.IndexOf("Äpfel"), Is.LessThan(names.IndexOf("Baking")), "as people look for it");
        Assert.That(catalog.Parts.Select(p => $"{p.Part} {p.Choices.Count}"),
            Is.EqualTo(new[] { "Work 0", "Education 6", "LookingFor 4", "Drinking 3", "Smoking 3", "Children 4", $"Languages {Enum.GetNames<Language>().Length}" }));
        Assert.That(shown, Is.Not.EqualTo(hidden));
    }

    [Test]
    public async Task There_is_one_interest_with_a_name()
    {
        var id = await createAsync("interests", new { Name = "Pâté", Enabled = true });
        Assert.That(await _administrator.SendAsync("POST", "/api/admin/interests", new { Name = " PÂTÉ ", Enabled = true }), Is.EqualTo("400 InvalidInput"));
        var other = await createAsync("interests", new { Name = "Pate", Enabled = true });
        Assert.That(await _administrator.SendAsync("PUT", $"/api/admin/interests/{other}", new { Name = "pâté", Enabled = true }), Is.EqualTo("400 InvalidInput"));
        Assert.That(await _administrator.SendAsync("PUT", $"/api/admin/interests/{id}", new { Name = "PÂTÉ", Enabled = true }), Is.EqualTo("200"), "its own name");

        var second = _servers.BrowserAt(0, _administrator.Id, Permission.ProfileCatalogAdmin);
        for (var i = 0; i < 10; i++)
            Assert.That(await Task.WhenAll(new[] { _administrator, second }.Select(b => b.SendAsync("POST", "/api/admin/interests", new { Name = $"New {i}", Enabled = true }))),
                Is.EquivalentTo(new[] { "201", "400 InvalidInput" }));
        foreach (var list in new[] { "questions", "interests" })
            Assert.That(await _administrator.SendAsync("PUT", $"/api/admin/{list}/{Guid.NewGuid()}", new { Text = "x", Name = "x", Enabled = true }), Is.EqualTo("404 NotFound"));
    }

    private async Task<(Browser, Browser)> twoTabsAsync()
    {
        var ada = await _servers.AddAsync();
        return (ada, _servers.BrowserAt(1, ada.Id));
    }

    private async Task<Guid> createAsync(string list, object input)
    {
        using var response = await _administrator.Client.PostAsync($"/api/admin/{list}", JsonContent.Create(input));
        Assert.That((int)response.StatusCode, Is.EqualTo(201));
        using var item = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        return item.RootElement.GetProperty("id").GetGuid();
    }

    private async Task<Guid[]> questionsAsync(int count) =>
        [.. (await _administrator.GetAsync<ProfileCatalogDTO>("/api/profile-catalog")).Questions.Take(count).Select(q => q.Id)];

    private async Task<Guid[]> interestsAsync(int count) =>
        [.. (await _administrator.GetAsync<ProfileCatalogDTO>("/api/profile-catalog")).Interests.Take(count).Select(i => i.Id)];

    private static Task<OwnMemberDTO> ownAsync(Browser browser) => browser.GetAsync<OwnMemberDTO>("/api/members/me");

    private static Task<string> answerAsync(Browser browser, params Guid[] questions) => browser.SendAsync("PUT", "/api/members/me/answers",
        new { Revision = 0, Answers = questions.Select(id => new { QuestionId = id, Answer = " The night  train. " }) });

    private static Task<string> chooseAsync(Browser browser, params Guid[] interests) =>
        browser.SendAsync("PUT", "/api/members/me/interests", new { InterestIds = interests });
}
