using System.Text.Json;
using LetsDate.Common.Models.DTOs;
using LetsDate.Common.Settings;
using LetsDate.Services.Members.Models.Members;
using LetsDate.Services.Members.Models.Members.DTOs;
using LetsDate.Services.Members.Models.Photos;
using LetsDate.Services.Members.Models.Profile;
using LetsDate.Services.Members.Services.Members;
using LetsDate.Tests.Infrastructure;
using LetsDate.Tests.Tables;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace LetsDate.Tests.Members;

/// <summary>Who sees whom, and what they see. Ada looks; the others are what their names say.</summary>
[TestFixtureSource(typeof(TestEngines), nameof(TestEngines.All))]
public sealed class MemberVisibilityTests(InternalDbType type)
{
    private static readonly DateTimeOffset now = new(2027, 2, 28, 12, 0, 0, TimeSpan.Zero);

    private TestEngineDatabase _database = null!;
    private TestApp _app = null!;
    private Guid _ada, _ben, _suspended, _disabled, _blocked, _blocker, _withoutProfile;
    private Photo[] _photos = null!;

    [OneTimeSetUp]
    public async Task Fill()
    {
        _database = new TestEngineDatabase(type);
        _app = startApp();
        await _app.CreateAccountsAsync();
        _ada = await _app.AddPersonAsync("ada-login");
        _ben = await _app.AddPersonAsync("ben-login");
        _suspended = await _app.AddPersonAsync("suspended-login", MemberState.Suspended);
        _disabled = await _app.AddPersonAsync("disabled-login", disabled: true);
        _blocked = await _app.AddPersonAsync("blocked-login");
        _blocker = await _app.AddPersonAsync("blocker-login");
        _withoutProfile = await _app.AddPersonAsync("nobody-login", state: null);

        await using var db = _database.Open();
        var (ada, ben) = (await db.Members.SingleAsync(m => m.Id == _ada), await db.Members.SingleAsync(m => m.Id == _ben));
        var (blocked, blocker) = (await db.Members.SingleAsync(m => m.Id == _blocked), await db.Members.SingleAsync(m => m.Id == _blocker));
        (Question first, Question second) = (TestRows.Question(), TestRows.Question());
        (Interest a, Interest b) = (TestRows.Interest("Äpfel pflücken"), TestRows.Interest("Zebras"));
        _photos = [.. Enum.GetValues<PhotoState>().Select((state, i) => photoOf(ben, i, state))];
        ben.MainPhotoId = _photos.Single(p => p.State == PhotoState.Approved).Id;
        (ben.HeightCm, ben.Work, ben.Languages, ben.LookingFor) = (181, "Baker", "hu,en", LookingFor.Friendship);
        db.AddRange(TestRows.Block(ada, blocked), TestRows.Block(blocker, ada), TestRows.Like(ada, ben), first, second, a, b,
            TestRows.Answer(ben, second, 0), TestRows.Answer(ben, first, 1), new MemberInterest { MemberId = _ben, InterestId = b.Id },
            new MemberInterest { MemberId = _ben, InterestId = a.Id });
        db.AddRange(_photos);
        await db.SaveChangesAsync();
    }

    [OneTimeTearDown]
    public async Task Stop()
    {
        if (_app != null)
            await _app.DisposeAsync();
        if (_database != null)
            await _database.DisposeAsync();
    }

    [Test]
    public async Task Only_active_members_see_each_other_and_a_block_works_in_both_directions()
    {
        Assert.That(await seenByAsync(_ada), Is.EquivalentTo(new[] { _ben }));
        Assert.That(await seenByAsync(_ben), Is.EquivalentTo(new[] { _ada, _blocked, _blocker }));
        Assert.That(await seenByAsync(_blocked), Is.EquivalentTo(new[] { _ben, _blocker }));
        Assert.That(await seenByAsync(_blocker), Is.EquivalentTo(new[] { _ben, _blocked }));
    }

    [Test]
    public async Task Who_is_no_active_member_sees_nobody()
    {
        Assert.That(await seenByAsync(_suspended), Is.Empty);
        Assert.That(await seenByAsync(_withoutProfile), Is.Empty);
        Assert.That(await seenByAsync(Guid.NewGuid()), Is.Empty);
    }

    [Test]
    public async Task The_state_of_an_account_among_the_members()
    {
        await using var scope = _app.Services.CreateAsyncScope();
        var current = scope.ServiceProvider.GetRequiredService<ICurrentMember>();
        Assert.That(await current.GetStatusAsync(_ada, CancellationToken.None), Is.EqualTo(MemberStatus.Active));
        Assert.That(await current.GetStatusAsync(_suspended, CancellationToken.None), Is.EqualTo(MemberStatus.Suspended));
        Assert.That(await current.GetStatusAsync(_withoutProfile, CancellationToken.None), Is.EqualTo(MemberStatus.NoProfile));
    }

    [Test]
    public async Task A_page_of_cards_has_the_number_of_all_and_says_whom_the_reader_likes()
    {
        var page = await readAsync(reader => reader.ListCardsAsync(_ben, all => all.OrderBy(m => m.Id), new QueryPageDTO { Offset = 1, Count = 1 },
            CancellationToken.None));
        Assert.That((page.Offset, page.Count, page.TotalItemCount, page.Items.Count()), Is.EqualTo((1, 1, 3, 1)));

        var card = (await readAsync(reader => reader.ListCardsAsync(_ada, all => all.OrderBy(m => m.Id), new QueryPageDTO(), CancellationToken.None)))
            .Items.Single();
        Assert.That((card.Id, card.KnownAs, card.City, card.Country, card.MainPhotoId, card.LikedByMe),
            Is.EqualTo((_ben, "Zoë", "Győr", Country.HU, _photos.Single(p => p.State == PhotoState.Approved).Id, true)));
        Assert.That(card.LastActiveAt, Is.EqualTo(TestRows.Now));
    }

    [Test]
    public async Task A_filter_cannot_bring_back_who_is_hidden() =>
        Assert.That(await readAsync(reader => reader.ListProfilesAsync(_ada, all => all.Where(m => m.Id == _blocker || m.Id == _suspended),
            CancellationToken.None)), Is.Empty);

    [Test]
    public async Task Another_member_sees_the_profile_without_what_is_private()
    {
        var ben = await profileOfBenAsync(_app);
        Assert.That((ben.LikedByMe, ben.LikesMe, ben.Facts.HeightCm, ben.Facts.Work, ben.Facts.LookingFor),
            Is.EqualTo((true, false, 181, "Baker", LookingFor.Friendship)));
        Assert.That(ben.Facts.Languages, Is.EqualTo(new[] { Language.hu, Language.en }));
        Assert.That(ben.Interests, Is.EqualTo(new[] { "Äpfel pflücken", "Zebras" }));
        Assert.That(ben.Answers, Has.Count.EqualTo(2));

        var json = JsonSerializer.SerializeToElement(ben, JsonSerializerOptions.Web);
        Assert.That(json.GetRawText(), Does.Not.Contain("login"), "the user name is half of a login");
        Assert.That(json.EnumerateObject().Select(p => p.Name).Where(name => name is "birthDate" or "state" or "suspendedReason"), Is.Empty);
        var photo = json.GetProperty("photos").EnumerateArray().Single();
        Assert.That(photo.EnumerateObject().Select(p => p.Name), Is.EquivalentTo(new[] { "id", "size" }));
        Assert.That(photo.GetProperty("id").GetGuid(), Is.EqualTo(ben.MainPhotoId));
    }

    // Born on February 29, 1996, and there is no such day in 2027.
    [Test]
    public async Task The_age_changes_on_the_birthday()
    {
        Assert.That((await profileOfBenAsync(_app)).Age, Is.EqualTo(30));
        await using var nextDay = startApp(now.AddDays(1));
        Assert.That((await profileOfBenAsync(nextDay)).Age, Is.EqualTo(31));
    }

    [Test]
    public async Task A_part_that_is_off_is_not_shown()
    {
        await using var app = startApp(now, ("ProfileSettings:Parts:Height", "false"), ("ProfileSettings:Parts:Languages", "false"));
        var facts = (await profileOfBenAsync(app)).Facts;
        Assert.That((facts.HeightCm, facts.Languages, facts.Work), Is.EqualTo(((int?)null, (IReadOnlyList<Language>?)null, "Baker")));
    }

    [Test]
    public async Task Members_see_all_of_themselves_and_moderators_see_everybody()
    {
        var own = await readAsync(reader => reader.GetOwnAsync(_ben, CancellationToken.None));
        Assert.That(own!.Photos.Select(p => p.Id), Is.EqualTo(_photos.Select(p => p.Id)));
        Assert.That((own.BirthDate, own.State), Is.EqualTo((new DateOnly(1996, 2, 29), MemberState.Active)));
        Assert.That(own.Answers.Select(a => a.QuestionId), Is.Unique);

        foreach (var (id, name) in new[] { (_ben, "ben-login"), (_suspended, "suspended-login"), (_disabled, "disabled-login"), (_blocker, "blocker-login") })
            Assert.That((await readAsync(reader => reader.GetForModeratorsAsync(id, CancellationToken.None)))!.UserName, Is.EqualTo(name));
        Assert.That((await readAsync(reader => reader.GetForModeratorsAsync(_ben, CancellationToken.None)))!.Photos, Has.Count.EqualTo(_photos.Length));

        Assert.That(await readAsync(reader => reader.GetOwnAsync(_withoutProfile, CancellationToken.None)), Is.Null);
        Assert.That(await readAsync(reader => reader.GetForModeratorsAsync(_withoutProfile, CancellationToken.None)), Is.Null);
    }

    private TestApp startApp(DateTimeOffset? time = null, params (string, string)[] settings) => new([.. _database.Settings, .. settings])
    {
        AddServices = services =>
        {
            TestAccounts.Add(services);
            services.AddSingleton<TimeProvider>(new TestClock(time ?? now));
        }
    };

    private static Photo photoOf(Member member, int position, PhotoState state)
    {
        var photo = TestRows.Photo(member, position);
        photo.State = state;
        return photo;
    }

    private async Task<Guid[]> seenByAsync(Guid viewerId)
    {
        await using var scope = _app.Services.CreateAsyncScope();
        var visible = await scope.ServiceProvider.GetRequiredService<IMemberVisibility>().VisibleToAsync(viewerId, CancellationToken.None);
        return await visible.Select(m => m.Id).ToArrayAsync();
    }

    private async Task<MemberDTO> profileOfBenAsync(TestApp app)
    {
        await using var scope = app.Services.CreateAsyncScope();
        return (await scope.ServiceProvider.GetRequiredService<IMemberReader>()
            .ListProfilesAsync(_ada, all => all.Where(m => m.Id == _ben), CancellationToken.None)).Single();
    }

    private async Task<T> readAsync<T>(Func<IMemberReader, Task<T>> read)
    {
        await using var scope = _app.Services.CreateAsyncScope();
        return await read(scope.ServiceProvider.GetRequiredService<IMemberReader>());
    }
}
