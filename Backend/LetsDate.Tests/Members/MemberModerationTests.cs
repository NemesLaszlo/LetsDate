using CommonLibraries;
using LetsDate.Common.Authorization;
using LetsDate.Common.Services.Transactions;
using LetsDate.Common.Settings;
using LetsDate.Services.Members.Models.Members;
using LetsDate.Services.Members.Models.Members.DTOs;
using LetsDate.Services.Members.Services.Members;
using LetsDate.Services.Safety.Models.Moderation.DTOs;
using LetsDate.Services.Safety.Models.Reports;
using LetsDate.Tests.Infrastructure;
using LetsDate.Tests.Tables;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace LetsDate.Tests.Members;

/// <summary>What moderators do with members, also while the member does something.</summary>
[TestFixtureSource(typeof(TestEngines), nameof(TestEngines.All))]
public sealed class MemberModerationTests(InternalDbType type)
{
    private TwoServers _servers = null!;
    private Browser _moderator = null!;
    private Browser _administrator = null!;
    private bool _hasNames;

    [OneTimeSetUp]
    public async Task Start()
    {
        _servers = await TwoServers.StartAsync(type);
        _moderator = await _servers.AddWithoutProfileAsync(Permission.Moderator);
        _administrator = await _servers.AddWithoutProfileAsync(Permission.SuperAdmin);
    }

    [OneTimeTearDown]
    public async Task Stop()
    {
        if (_servers != null)
            await _servers.DisposeAsync();
    }

    [Test]
    public async Task Cleared_texts_are_gone_and_an_old_page_does_not_bring_them_back()
    {
        var ada = await _servers.AddAsync();
        var questions = await questionsAsync();
        var page = await ownAsync(ada);
        Assert.That(await saveAsync(ada, page.Revision), Is.EqualTo("200"));
        Assert.That(await answerAsync(ada, page.Revision, questions), Is.EqualTo("200"), "one's own changes make no page old");

        Assert.That(await _moderator.SendAsync("POST", $"/api/moderation/members/{ada.Id}/clear-texts"), Is.EqualTo("204"));
        var cleared = await ownAsync(ada);
        Assert.That((cleared.KnownAs, cleared.City, cleared.AboutMe, cleared.Facts.Work, cleared.Facts.HeightCm, cleared.Answers.Count),
            Is.EqualTo(("Member", "", "", (string?)null, 170, 0)));

        Assert.That(await saveAsync(ada, page.Revision), Is.EqualTo("409 ProfileChanged"));
        Assert.That(await answerAsync(ada, page.Revision, questions), Is.EqualTo("409 ProfileChanged"));
        Assert.That(await saveAsync(ada, cleared.Revision, city: ""), Is.EqualTo("400 InvalidInput"), "the town is missing now");
        Assert.That(await saveAsync(ada, cleared.Revision), Is.EqualTo("200"));
        Assert.That(await answerAsync(ada, cleared.Revision, questions), Is.EqualTo("200"));
    }

    [Test]
    public async Task Texts_that_are_saved_and_cleared_at_the_same_moment_stay_cleared()
    {
        var ada = await _servers.AddAsync();
        var questions = await questionsAsync();
        for (var i = 0; i < 25; i++)
        {
            var revision = (await ownAsync(ada)).Revision;
            Assert.That(await saveAsync(ada, revision), Is.EqualTo("200"));
            var answers = await Task.WhenAll(saveAsync(ada, revision), answerAsync(ada, revision, questions), saveAsync(ada, revision),
                _moderator.SendAsync("POST", $"/api/moderation/members/{ada.Id}/clear-texts"));
            Assert.That(answers[..3], Is.All.AnyOf("200", "409 ProfileChanged"));
            Assert.That(answers[3], Is.EqualTo("204"));
            var own = await ownAsync(ada);
            Assert.That((own.KnownAs, own.City, own.AboutMe, own.Facts.Work, own.Answers.Count), Is.EqualTo(("Member", "", "", (string?)null, 0)));
        }
    }

    [Test]
    public async Task A_suspended_member_reads_the_reason_and_can_change_nothing()
    {
        var (ada, ben) = (await _servers.AddAsync(), await _servers.AddAsync());
        var revision = (await ownAsync(ada)).Revision;
        Assert.That(await suspendAsync(_moderator, ada, " First. "), Is.EqualTo("204"));
        Assert.That(await suspendAsync(_moderator, ada, "Second."), Is.EqualTo("204"));
        var own = await ownAsync(ada);
        Assert.That((own.State, own.SuspendedReason), Is.EqualTo((MemberState.Suspended, "Second.")));
        Assert.That(await saveAsync(ada, revision), Is.EqualTo("403 MemberSuspended"));
        Assert.That(await ben.SendAsync("GET", $"/api/members/{ada.Id}"), Is.EqualTo("404 NotFound"));

        Assert.That(await _moderator.SendAsync("PUT", $"/api/moderation/members/{ada.Id}/suspended", new { Suspended = false }), Is.EqualTo("204"));
        own = await ownAsync(ada);
        Assert.That((own.State, own.SuspendedReason), Is.EqualTo((MemberState.Active, (string?)null)));
        Assert.That(await ben.SendAsync("GET", $"/api/members/{ada.Id}"), Is.EqualTo("200"));
    }

    // The filter lets the request in while the member is active. The change itself has to look again.
    [Test]
    public async Task Whoever_was_suspended_a_moment_ago_saves_nothing_more()
    {
        var ada = await _servers.AddAsync();
        for (var i = 0; i < 25; i++)
        {
            var saves = Task.WhenAll(Enumerable.Range(0, 4).Select(n => saveAsync(_servers.BrowserAt(n % 2, ada.Id), long.MaxValue, $"Try {i} {n}")));
            Assert.That(await suspendAsync(_moderator, ada, "Spam."), Is.EqualTo("204"));
            var name = (await _servers.ReadAsync(ada.Id)).KnownAs;
            Assert.That(await saves, Is.All.AnyOf("200", "403 MemberSuspended"));
            Assert.That((await _servers.ReadAsync(ada.Id)).KnownAs, Is.EqualTo(name));
            await _moderator.SendAsync("PUT", $"/api/moderation/members/{ada.Id}/suspended", new { Suspended = false });
        }
    }

    [Test]
    public async Task Only_an_administrator_touches_somebody_with_a_permission_and_nobody_themselves()
    {
        var other = await _servers.AddAsync(hasPermissions: true);
        var own = _servers.BrowserAt(0, other.Id, Permission.Moderator);
        var ownAsAdministrator = _servers.BrowserAt(0, other.Id, Permission.SuperAdmin);
        foreach (var (browser, expected) in new[] { (_moderator, "403 Forbidden"), (own, "403 Forbidden"), (ownAsAdministrator, "403 Forbidden"), (_administrator, "204") })
        {
            Assert.That(await suspendAsync(browser, other, "Spam."), Is.EqualTo(expected));
            Assert.That(await browser.SendAsync("PUT", $"/api/moderation/members/{other.Id}/suspended", new { Suspended = false }), Is.EqualTo(expected));
            Assert.That((await _servers.ReadAsync(other.Id)).KnownAs, Is.EqualTo("Zoë"));
            Assert.That(await browser.SendAsync("POST", $"/api/moderation/members/{other.Id}/clear-texts"), Is.EqualTo(expected));
        }
        Assert.That((await _servers.ReadAsync(other.Id)).KnownAs, Is.EqualTo("Member"));
        foreach (var nobody in new[] { Guid.NewGuid(), _moderator.Id })
            Assert.That(await _moderator.SendAsync("POST", $"/api/moderation/members/{nobody}/clear-texts"), Is.EqualTo("404 NotFound"));
    }

    [TestCase(false)]
    [TestCase(true)]
    public async Task Each_action_belongs_to_the_transaction_around_it(bool fails)
    {
        var moderator = new Moderator(_moderator.Id, false);
        var actions = new Dictionary<string, Func<IMemberModerationService, Guid, Task>>
        {
            ["suspend"] = (service, id) => service.SuspendAsync(id, "Spam.", moderator, CancellationToken.None),
            ["reinstate"] = (service, id) => service.ReinstateAsync(id, moderator, CancellationToken.None),
            ["clear"] = (service, id) => service.ClearTextsAsync(id, moderator, CancellationToken.None)
        };
        foreach (var (name, act) in actions)
        {
            var member = TestRows.Member();
            member.State = name == "reinstate" ? MemberState.Suspended : MemberState.Active;
            await _servers.AddAsync(member);
            await using (var db = _servers.Open())
            {
                db.Add(TestRows.Answer(member, await db.Questions.FirstAsync(), 0));
                await db.SaveChangesAsync();
            }
            var before = await stateAsync(member.Id);
            await _servers.UseAsync(async services =>
            {
                var work = services.GetRequiredService<ITransactionService>().RunAsync(async () =>
                {
                    await act(services.GetRequiredService<IMemberModerationService>(), member.Id);
                    if (fails)
                        throw new InvalidOperationException("the report cannot be closed");
                }, CancellationToken.None);
                if (fails)
                    Assert.That(() => work, Throws.InvalidOperationException);
                else
                    await work;
            });
            Assert.That(await stateAsync(member.Id), fails ? Is.EqualTo(before) : Is.Not.EqualTo(before), name);
        }
    }

    // The same members on every engine, in the same order.
    [TestCase("chloë", "Chloë Q-One, chloë q-two")]
    [TestCase("CHLOË", "Chloë Q-One, chloë q-two")]
    [TestCase("chloe\u0308", "Chloë Q-One, chloë q-two")]
    [TestCase("chloe", "Chloe Q-Three")]
    [TestCase("q-", "Chloe Q-Three, Chloë Q-One, chloë q-two, Q-_100%, Émile Q-Four")]
    [TestCase(" émile ", "Émile Q-Four")]
    [TestCase("_100%", "Q-_100%")]
    [TestCase("%", "Q-_100%")]
    [TestCase("ÁRVÍZ", "Q-_100%", Description = "the user name")]
    [TestCase("arviz", "")]
    public async Task The_search_knows_accents_and_no_upper_case(string search, string expected)
    {
        await addNamesAsync();
        var page = await _moderator.GetAsync<PaginationDTO<ModerationMemberCardDTO>>($"/api/moderation/members?search={Uri.EscapeDataString(search)}");
        Assert.That(string.Join(", ", page.Items.Select(m => m.KnownAs)), Is.EqualTo(expected));
        Assert.That(page.TotalItemCount, Is.EqualTo(page.Items.Count()));
    }

    [Test]
    public async Task The_list_has_every_member_and_a_filter_for_the_suspended_ones()
    {
        await addNamesAsync();
        var all = await _moderator.GetAsync<PaginationDTO<ModerationMemberCardDTO>>("/api/moderation/members?search=q-&count=2&offset=1");
        Assert.That((all.TotalItemCount, all.Items.Count(), all.Offset, all.Count), Is.EqualTo((5, 2, 1, 2)));
        Assert.That(all.Items.First().KnownAs, Is.EqualTo("Chloë Q-One"));
        foreach (var (state, names) in new[] { (MemberState.Suspended, new[] { "chloë q-two" }), (MemberState.Active, ["Chloe Q-Three", "Chloë Q-One", "Q-_100%", "Émile Q-Four"]) })
        {
            var some = await _moderator.GetAsync<PaginationDTO<ModerationMemberCardDTO>>($"/api/moderation/members?search=q-&state={state}");
            Assert.That(some.Items.Select(m => m.KnownAs), Is.EqualTo(names));
            Assert.That(some.Items.Select(m => m.State), Is.All.EqualTo(state));
        }
    }

    [Test]
    public async Task Moderators_do_not_learn_from_the_numbers_that_a_report_concerns_them()
    {
        var (reported, reporter) = (TestRows.Member(), TestRows.Member());
        await _servers.AddAsync(reported);
        await _servers.AddAsync(reporter);
        await using (var db = _servers.Open())
        {
            db.AddRange(report(reporter, ReportState.Open), report(null, ReportState.Open), report(null, ReportState.Closed));
            await db.SaveChangesAsync();
        }
        await expectAsync(_moderator, 2, 1);
        await expectAsync(_servers.BrowserAt(0, reporter.Id, Permission.Moderator), 1, 1);
        await expectAsync(_servers.BrowserAt(0, reported.Id, Permission.Moderator), 0, 0);
        Assert.That(await _moderator.SendAsync("GET", $"/api/moderation/members/{Guid.NewGuid()}"), Is.EqualTo("404 NotFound"));

        async Task expectAsync(Browser browser, int open, int closed)
        {
            var member = await browser.GetAsync<ModerationMemberDTO>($"/api/moderation/members/{reported.Id}");
            Assert.That((member.Member.Id, member.OpenReports, member.ClosedReports), Is.EqualTo((reported.Id, open, closed)));
        }

        Report report(Member? by, ReportState state)
        {
            var row = TestRows.Report(by, reported);
            row.State = state;
            return row;
        }
    }

    private async Task addNamesAsync()
    {
        if (_hasNames)
            return;
        _hasNames = true;
        foreach (var (name, userName, state) in new[]
        {
            ("Chloë Q-One", "q1", MemberState.Active), ("chloë q-two", "q2", MemberState.Suspended), ("Chloe Q-Three", "q3", MemberState.Active),
            ("Émile Q-Four", "q4", MemberState.Active), ("Q-_100%", "Árvíztűrő", MemberState.Active)
        })
        {
            var member = TestRows.Member();
            (member.KnownAs, member.State) = (name, state);
            await _servers.AddAsync(member, userName);
        }
    }

    private async Task<(MemberState, string?, string, string, int)> stateAsync(Guid id)
    {
        await using var db = _servers.Open();
        var member = await db.Members.SingleAsync(m => m.Id == id);
        return (member.State, member.SuspendedReason, member.KnownAs, member.City, await db.MemberAnswers.CountAsync(a => a.MemberId == id));
    }

    private async Task<Guid[]> questionsAsync()
    {
        await using var db = _servers.Open();
        return await db.Questions.OrderBy(q => q.Id).Take(3).Select(q => q.Id).ToArrayAsync();
    }

    private static Task<OwnMemberDTO> ownAsync(Browser browser) => browser.GetAsync<OwnMemberDTO>("/api/members/me");

    private static Task<string> suspendAsync(Browser moderator, Browser member, string reason) =>
        moderator.SendAsync("PUT", $"/api/moderation/members/{member.Id}/suspended", new SuspendMemberDTO { Suspended = true, Reason = reason });

    private static Task<string> answerAsync(Browser browser, long revision, Guid[] questions) => browser.SendAsync("PUT", "/api/members/me/answers",
        new { Revision = revision, Answers = questions.Select(id => new { QuestionId = id, Answer = "Something rude." }) });

    private static Task<string> saveAsync(Browser browser, long revision, string knownAs = "Rude", string city = "Graz") =>
        browser.SendAsync("PUT", "/api/members/me", new UpdateMemberDTO
        {
            Revision = revision,
            KnownAs = knownAs,
            City = city,
            Country = Country.AT,
            AboutMe = "Something rude.",
            Facts = new() { Work = "Something rude", HeightCm = 170 }
        });
}
