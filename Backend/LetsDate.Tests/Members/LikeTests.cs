using System.Net.Http.Json;
using System.Text.RegularExpressions;
using CommonLibraries;
using LetsDate.Common.Services.Transactions;
using LetsDate.Common.Settings;
using LetsDate.Database.Services;
using LetsDate.Services.Members.Models.Likes.DTOs;
using LetsDate.Services.Members.Services.Notifications;
using LetsDate.Tests.Infrastructure;
using LetsDate.Tests.Tables;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace LetsDate.Tests.Members;

/// <summary>Who likes whom, who is told about it, and what nobody finds out.</summary>
[TestFixtureSource(typeof(TestEngines), nameof(TestEngines.All))]
public sealed class LikeTests(InternalDbType type)
{
    private const int Races = 100;

    private readonly TestNotifier _notifier = new();
    private readonly Interruption _interruption = new();
    private TwoServers _servers = null!;

    [OneTimeSetUp]
    public async Task Start() => _servers = await TwoServers.StartAsync(type, services =>
    {
        services.AddSingleton<IMemberNotifier>(_notifier);
        services.AddScoped<TransactionService>();
        services.AddScoped<ITransactionService>(s => new InterruptedTransactions(s.GetRequiredService<TransactionService>(), _interruption));
    });

    [OneTimeTearDown]
    public async Task Stop()
    {
        if (_servers != null)
            await _servers.DisposeAsync();
    }

    [SetUp]
    public void Forget()
    {
        _notifier.Matches.Clear();
        _interruption.Before = null;
        _interruption.After = null;
    }

    [Test]
    public async Task Two_who_like_each_other_at_the_same_moment_both_learn_it()
    {
        for (var round = 0; round < Races; round++)
        {
            var ada = await addAsync("Ada");
            var added = await addAsync("Ben");
            var ben = _servers.BrowserAt(1, added.Id);
            _notifier.Matches.Clear();

            var adasLike = likeAsync(ada, ben.Id);
            var bensLike = likeAsync(ben, ada.Id);
            await Task.WhenAll(adasLike, bensLike);

            // Whoever was second gets it as the answer. The first one is told. When nobody was first, both of it happens.
            Assert.That(await adasLike || await bensLike, $"round {round}: nobody got it as the answer");
            var toldAda = _notifier.Matches.Count(m => m == (ada.Id, ben.Id, "Ben"));
            var toldBen = _notifier.Matches.Count(m => m == (ben.Id, ada.Id, "Ada"));
            Assert.That(toldAda, Is.EqualTo(await bensLike ? 1 : 0), $"round {round}: Ada is told when Ben's like found hers");
            Assert.That(toldBen, Is.EqualTo(await adasLike ? 1 : 0), $"round {round}: Ben is told when Ada's like found his");
            Assert.That(_notifier.Matches, Has.Count.EqualTo(toldAda + toldBen), $"round {round}: nobody else is told");

            // A page that is loaded now shows it to both, also when a message got lost.
            Assert.That(await listAsync(ada, "Mutual"), Is.EqualTo("Ben"), $"round {round}");
            Assert.That(await listAsync(ben, "Mutual"), Is.EqualTo("Ada"), $"round {round}");
        }
    }

    [Test]
    public async Task The_first_one_is_told_once_and_the_second_one_gets_it_as_the_answer()
    {
        var ada = await addAsync("Ada");
        var ben = await addAsync("Ben");

        Assert.That(await likeAsync(ada, ben.Id), Is.False);
        Assert.That(await likeAsync(ada, ben.Id), Is.False, "liking twice is no error");
        Assert.That(_notifier.Matches, Is.Empty, "a like alone is no news for anybody");

        Assert.That(await likeAsync(ben, ada.Id), Is.True);
        Assert.That(_notifier.Matches, Is.EqualTo(new[] { (ada.Id, ben.Id, "Ben") }));

        Assert.That(await likeAsync(ben, ada.Id), Is.True);
        Assert.That(await likeAsync(ada, ben.Id), Is.True);
        Assert.That(_notifier.Matches, Has.Count.EqualTo(1), "a like that is there already tells nobody");
    }

    [Test]
    public async Task The_same_like_from_two_tabs_is_one()
    {
        for (var round = 0; round < Races; round++)
        {
            var ada = await addAsync("Ada");
            var secondTab = _servers.BrowserAt(1, ada.Id);
            var ben = await addAsync("Ben");
            await likeAsync(ben, ada.Id);
            _notifier.Matches.Clear();

            var answers = await Task.WhenAll(likeAsync(ada, ben.Id), likeAsync(secondTab, ben.Id));

            Assert.That(answers, Is.All.True, $"round {round}");
            Assert.That(_notifier.Matches, Is.EqualTo(new[] { (ben.Id, ada.Id, "Ada") }), $"round {round}");
        }
    }

    [Test]
    public async Task A_like_deletes_only_the_own_pass_of_that_person()
    {
        var ada = await addAsync("Ada");
        var ben = await addAsync("Ben");
        var carl = await addAsync("Carl");
        Assert.That(await passAsync(ada, ben.Id), Is.EqualTo("204"));
        Assert.That(await passAsync(ada, carl.Id), Is.EqualTo("204"));
        Assert.That(await passAsync(ben, ada.Id), Is.EqualTo("204"));

        await likeAsync(ada, ben.Id);

        await using var db = _servers.Open();
        var passed = await db.MemberPasses.Where(p => p.MemberId == ada.Id || p.MemberId == ben.Id).Select(p => p.TargetId).ToArrayAsync();
        Assert.That(passed, Is.EquivalentTo(new[] { carl.Id, ada.Id }));
    }

    [Test]
    public async Task A_like_can_be_taken_back()
    {
        var ada = await addAsync("Ada");
        var ben = await addAsync("Ben");
        Assert.That(await removeAsync(ada, ben.Id), Is.EqualTo("204"), "there is none");
        await likeAsync(ada, ben.Id);
        await likeAsync(ben, ada.Id);

        Assert.That(await removeAsync(ada, ben.Id), Is.EqualTo("204"));

        Assert.That(await listAsync(ada, "Liked"), Is.Empty);
        Assert.That(await listAsync(ben, "LikedBy"), Is.Empty);
        Assert.That(await listAsync(ben, "Mutual"), Is.Empty);
        Assert.That(await listAsync(ada, "LikedBy"), Is.EqualTo("Ben"), "the other like stays");
    }

    [Test]
    public async Task The_lists_have_the_newest_like_first_and_say_what_is_mutual()
    {
        var ada = await addAsync("Ada");
        var ben = await addAsync("Ben");
        var carl = await addAsync("Carl");
        var dan = await addAsync("Dan");

        // Ada liked Ben first and Carl later. But Ben answered last, so it became mutual with him later than with Carl.
        await likeLaterAsync(ada, ben);
        await likeLaterAsync(carl, ada);
        await likeLaterAsync(ada, carl);
        await likeLaterAsync(ada, dan);
        await likeLaterAsync(ben, ada);

        Assert.That(await pageAsync(ada, ""), Is.EqualTo("Dan, Carl (mutual), Ben (mutual) of 3"), "without a name it is the first list");
        Assert.That(await pageAsync(ada, "?list=LikedBy"), Is.EqualTo("Ben (mutual), Carl (mutual) of 2"));
        Assert.That(await pageAsync(ada, "?list=Mutual"), Is.EqualTo("Ben (mutual), Carl (mutual) of 2"));
        Assert.That(await pageAsync(dan, "?list=LikedBy"), Is.EqualTo("Ada of 1"));
        Assert.That(await pageAsync(ada, "?count=1&offset=1"), Is.EqualTo("Carl (mutual) of 3"));
    }

    [Test]
    public async Task Nobody_likes_themselves()
    {
        var ada = await addAsync("Ada");

        Assert.That(await ada.SendAsync("POST", "/api/likes", new { MemberId = ada.Id }), Is.EqualTo("400 InvalidInput"));
    }

    // Ben likes Ada and then blocks her. In the second case she liked and passed him before.
    [TestCase(false)]
    [TestCase(true)]
    public async Task Who_was_blocked_gets_the_answers_of_somebody_who_does_not_exist(bool didChoose)
    {
        var ada = await addAsync("Ada");
        var ben = await addAsync("Ben");
        await likeAsync(ben, ada.Id);
        if (didChoose)
        {
            await likeAsync(ada, ben.Id);
            await passAsync(ada, ben.Id);
        }
        await blockAsync(ben.Id, ada.Id);
        _notifier.Matches.Clear();

        var aboutBen = await everythingAboutAsync(ben.Id, ada);
        var aboutNobody = await everythingAboutAsync(Guid.NewGuid(), ada);

        Assert.That(aboutBen, Is.EqualTo(aboutNobody));
        Assert.That(aboutBen, Does.StartWith("likes: 404").And.Contain("There is no such member."));
        Assert.That(aboutBen, Does.Contain("discover/passes/undo: 204").And.Contain("likes/remove: 204"));
        Assert.That(_notifier.Matches, Is.Empty);
    }

    [Test]
    public async Task A_block_from_another_tab_meanwhile_leaves_no_like()
    {
        var ada = await addAsync("Ada");
        var ben = await addAsync("Ben");
        await likeAsync(ben, ada.Id);
        _interruption.After = () => blockAsync(ada.Id, ben.Id);

        Assert.That(await ada.SendAsync("POST", "/api/likes", new { MemberId = ben.Id }), Is.EqualTo("404 NotFound"));

        Assert.That(await countLikesOfAsync(ada), Is.Zero);
        Assert.That(_notifier.Matches, Is.Empty);
    }

    [Test]
    public async Task A_block_of_the_other_one_meanwhile_does_not_show()
    {
        var ada = await addAsync("Ada");
        var ben = await addAsync("Ben");
        await likeAsync(ben, ada.Id);
        _interruption.After = () => blockAsync(ben.Id, ada.Id);

        Assert.That(await likeAsync(ada, ben.Id), Is.False, "it looks as if he did not like her");

        Assert.That(await countLikesOfAsync(ada), Is.EqualTo(1), "her like stays, the same as one from before the block");
        Assert.That(_notifier.Matches, Is.Empty);
    }

    [Test]
    public async Task An_account_that_is_deleted_meanwhile_is_no_server_error()
    {
        var ada = await addAsync("Ada");
        var ben = await addAsync("Ben");
        var carl = await addAsync("Carl");

        _interruption.Before = () => deleteAsync(ben.Id);
        Assert.That(await ada.SendAsync("POST", "/api/likes", new { MemberId = ben.Id }), Is.EqualTo("404 NotFound"), "the account of the other one");

        _interruption.Before = () => deleteAsync(ada.Id);
        Assert.That(await ada.SendAsync("POST", "/api/likes", new { MemberId = carl.Id }), Is.EqualTo("401 LoginRequired"), "one's own account");
    }

    private Task<Browser> addAsync(string name)
    {
        var member = TestRows.Member(Guid.CreateVersion7());
        member.KnownAs = name;
        return _servers.AddAsync(member);
    }

    private static async Task<bool> likeAsync(Browser browser, Guid memberId)
    {
        using var response = await browser.Client.PostAsync("/api/likes", JsonContent.Create(new { MemberId = memberId }));
        response.EnsureSuccessStatusCode();

        var like = await response.Content.ReadFromJsonAsync<LikeDTO>(TwoServers.Json);
        return like!.Mutual;
    }

    private async Task likeLaterAsync(Browser from, Browser to)
    {
        _servers.Clock.Now += TimeSpan.FromMinutes(1);
        await likeAsync(from, to.Id);
    }

    private static Task<string> removeAsync(Browser browser, Guid memberId) => browser.SendAsync("POST", "/api/likes/remove", new { MemberId = memberId });

    private static Task<string> passAsync(Browser browser, Guid memberId) => browser.SendAsync("POST", "/api/discover/passes", new { MemberId = memberId });

    private static async Task<string> listAsync(Browser browser, string list)
    {
        var page = await browser.GetAsync<PaginationDTO<LikedMemberDTO>>($"/api/likes?list={list}");
        return string.Join(", ", page.Items.Select(m => m.KnownAs));
    }

    private static async Task<string> pageAsync(Browser browser, string query)
    {
        var page = await browser.GetAsync<PaginationDTO<LikedMemberDTO>>($"/api/likes{query}");
        var names = page.Items.Select(m => m.Mutual ? $"{m.KnownAs} (mutual)" : m.KnownAs);
        return $"{string.Join(", ", names)} of {page.TotalItemCount}";
    }

    /// <summary>Every answer that somebody gets who asks for a member, without the ids of the requests.</summary>
    private static async Task<string> everythingAboutAsync(Guid memberId, Browser browser)
    {
        var answers = new List<string>();
        foreach (var path in new[] { "likes", "discover/passes", "discover/passes/undo", "likes/remove" })
        {
            using var response = await browser.Client.PostAsync($"/api/{path}", JsonContent.Create(new { MemberId = memberId }));
            answers.Add($"{path}: {(int)response.StatusCode} {await response.Content.ReadAsStringAsync()}");
        }
        foreach (var list in new[] { "Liked", "LikedBy", "Mutual" })
            answers.Add(await browser.ReadAsync($"/api/likes?list={list}"));

        return Regex.Replace(string.Join('\n', answers), "\"requestId\":\"[^\"]*\"", "");
    }

    private async Task<int> countLikesOfAsync(Browser browser)
    {
        await using var db = _servers.Open();
        return await db.MemberLikes.CountAsync(l => l.SourceId == browser.Id);
    }

    private async Task blockAsync(Guid blockerId, Guid blockedId)
    {
        var blocker = await _servers.ReadAsync(blockerId);
        var blocked = await _servers.ReadAsync(blockedId);

        await using var db = _servers.Open();
        db.Add(TestRows.Block(blocker, blocked));
        await db.SaveChangesAsync();
    }

    private async Task deleteAsync(Guid memberId)
    {
        await using var db = _servers.Open();
        await db.Members.Where(m => m.Id == memberId).ExecuteDeleteAsync();
        await TestAccounts.DeleteAsync(db, memberId);
    }
}
