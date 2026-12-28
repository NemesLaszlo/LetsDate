using System.Diagnostics;
using System.Globalization;
using System.Text;
using LetsDate.Common.Settings;
using LetsDate.Database;
using LetsDate.Database.Services;
using LetsDate.Services.Members.Models.Blocks;
using LetsDate.Services.Members.Models.Discover;
using LetsDate.Services.Members.Models.Discover.DTOs;
using LetsDate.Services.Members.Models.Likes;
using LetsDate.Services.Members.Models.Members;
using LetsDate.Services.Members.Models.Members.DTOs;
using LetsDate.Services.Members.Models.Profile;
using LetsDate.Services.Members.Services.Discover;
using LetsDate.Services.Members.Services.Likes;
using LetsDate.Services.Members.Services.Members;
using LetsDate.Services.Members.Services.Notifications;
using LetsDate.Services.Members.Settings;
using LetsDate.Tests.Infrastructure;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging.Abstractions;

namespace LetsDate.Tests.Tables;

/// <summary>
/// The list of members, Discover and the likes are fast enough with 100,000 members on PostgreSQL and SQL Server. This takes minutes, so it only
/// runs with <c>LETSDATE_SPEED_TESTS=1</c>, and on an engine other than SQLite also with <c>LETSDATE_LIVE_TESTS=1</c>. The file <c>member-list-&lt;engine&gt;.txt</c> next to the tests then has the time
/// and the plan of every query.
/// </summary>
[TestFixtureSource(typeof(TestEngines), nameof(TestEngines.All))]
public sealed class MemberListSpeedTests(InternalDbType type)
{
    private const int MemberCount = 100_000;
    private const int LargeCountryCount = 30_000;
    private const int SmallCountryCount = 50;
    private const int ChoiceCount = 30_000;
    private const int LikerCount = 10_000;
    private const Country LargeCountry = Country.HU;
    private const Country SmallCountry = Country.LI;
    private static readonly TimeSpan limit = TimeSpan.FromMilliseconds(200);
    private static readonly DateTime now = TestRows.Now;

    private readonly StringBuilder _plans = new();
    private readonly List<(string Name, TimeSpan Fastest, TimeSpan Median)> _times = [];
    private TestEngineDatabase _database = null!;
    private Guid[] _interests = null!;
    private int _judged;

    // Both are men who like and passed 30,000 people each. The first one has some women left, the second one none.
    private readonly Guid _caller = Guid.NewGuid();
    private readonly Guid _finished = Guid.NewGuid();
    // A woman whom 10,000 people like, and who likes some of them.
    private readonly Guid _popular = Guid.NewGuid();

    [OneTimeSetUp]
    public async Task Fill()
    {
        if (Environment.GetEnvironmentVariable("LETSDATE_SPEED_TESTS") != "1")
            Assert.Ignore("Set LETSDATE_SPEED_TESTS=1 to run the tests that fill a database with 100,000 members.");
        _database = new TestEngineDatabase(type);
        await _database.MigrateAsync();
        await using (var db = _database.Open())
            _interests = await db.Interests.OrderBy(i => i.Name).Select(i => i.Id).ToArrayAsync();
        var random = new Random(1);
        var members = createMembers(random);
        await saveAsync(members);
        await saveAsync(members.SelectMany(m => random.GetItems(_interests, random.Next(6)).Distinct()
            .Select(interest => new MemberInterest { MemberId = m.Id, InterestId = interest })));
        await saveChoicesAsync(_caller, members, keep: 200);
        await saveChoicesAsync(_finished, members, keep: 0);
        await savePopularAsync(members);
        // Some block the caller, and the caller blocks others.
        await saveAsync(members.Skip(1000).Take(200).Select(m => new MemberBlock { BlockerId = _caller, BlockedId = m.Id, CreatedAt = now })
            .Concat(members.Skip(2000).Take(200).Select(m => new MemberBlock { BlockerId = m.Id, BlockedId = _caller, CreatedAt = now })));
        await finishAsync();
    }

    /// <summary>Each test judges only what it measured itself.</summary>
    [SetUp]
    public void StartToMeasure() => _judged = _times.Count;

    [OneTimeTearDown]
    public async Task Delete()
    {
        if (_database == null)
            return; // this engine is left out
        await _database.DisposeAsync();
        var file = Path.Combine(TestContext.CurrentContext.WorkDirectory, $"member-list-{type}.txt");
        await File.WriteAllTextAsync(file, "fastest    median of ten\n" + string.Join('\n', _times.Select(t =>
            $"{t.Fastest.TotalMilliseconds,7:F1} {t.Median.TotalMilliseconds,9:F1} ms  {t.Name}")) + "\n" + _plans);
        TestContext.AddTestAttachment(file);
    }

    [Test]
    public async Task Every_page_of_the_list_is_fast()
    {
        await using var db = _database.Open();
        var visibility = visibilityOf(db);
        var filter = filterOf(db);
        var reader = readerOf(db);
        foreach (var (where, country) in new[] { ("large country", $"{LargeCountry}"), ("small country", $"{SmallCountry}"), ("any country", MemberFilterDTO.AnyCountry) })
            foreach (var (what, lookingFor, interests) in new (string, LookingFor?, Guid[])[]
            {
                ("no filter", null, []), ("looking for", LookingFor.LongTerm, []), ("one interest", null, _interests[..1]), ("five interests", null, _interests[..5])
            })
            {
                // The widest range of ages. The caller is a man, so without a gender he looks for women.
                var fits = await filter.CreateAsync(_caller,
                    new QueryMemberDTO { Country = country, MinAge = 18, MaxAge = 99, LookingFor = lookingFor, Interests = interests }, CancellationToken.None);
                var found = fits(await visibility.VisibleToAsync(_caller, CancellationToken.None));
                await measureAsync($"list, {where}, {what}, number of all", () => found.CountAsync(), found.GroupBy(_ => 1).Select(all => all.Count()));
                foreach (var offset in new[] { 0, 5000 })
                    foreach (var order in Enum.GetValues<MemberOrder>())
                        await measureAsync($"list, {where}, {what}, {order}, from {offset}",
                            reader.SelectCards(MemberService.InOrder(found, order), _caller, offset, 12));
            }
        assertAllWereFast();
    }

    [Test]
    public async Task Discover_is_fast()
    {
        await using var db = _database.Open();
        await measureDiscoverAsync(db, _caller, "some are left", 5);
        await measureDiscoverAsync(db, _finished, "nobody is left", 0);
        assertAllWereFast();
    }

    /// <param name="db">The database.</param>
    /// <param name="readerId">Who looks. He gets everybody whom he can search for.</param>
    /// <param name="who">For the file.</param>
    /// <param name="expected">How many he finds outside the small country.</param>
    private async Task measureDiscoverAsync(AppDb db, Guid readerId, string who, int expected)
    {
        var reader = readerOf(db);
        var discover = new DiscoverService(db, reader, visibilityOf(db), filterOf(db), new TestAccounts(db), new TestClock(now));

        foreach (var country in new[] { $"{LargeCountry}", $"{SmallCountry}", MemberFilterDTO.AnyCountry })
        {
            var query = new QueryDiscoverDTO { Country = country, MinAge = 18, MaxAge = 99 };
            var fits = await filterOf(db).CreateAsync(readerId, query, CancellationToken.None);
            var members = fits(await visibilityOf(db).VisibleToAsync(readerId, CancellationToken.None));
            var next = discover.SelectNext(members, readerId, query.Count);

            var found = await measureAsync($"Discover, country {country}, {who}", reader.SelectProfiles(next, readerId));

            if (country != $"{SmallCountry}")
                Assert.That(found, Is.EqualTo(expected), $"{country}, {who}");
        }
    }

    [Test]
    public async Task The_lists_of_likes_are_fast()
    {
        await using var db = _database.Open();
        await measureLikesAsync(db, _caller, "likes many");
        await measureLikesAsync(db, _popular, "is liked by many");
        assertAllWereFast();
    }

    private async Task measureLikesAsync(AppDb db, Guid readerId, string who)
    {
        var reader = readerOf(db);
        var transactions = new TransactionService(db, NullLogger<TransactionService>.Instance);
        var likes = new LikeService(db, reader, visibilityOf(db), new TestAccounts(db), transactions, new SilentNotifier(), new TestClock(now));

        foreach (var list in Enum.GetValues<LikeList>())
        {
            var visible = await visibilityOf(db).VisibleToAsync(readerId, CancellationToken.None);
            var found = likes.SelectList(visible, readerId, list);

            await measureAsync($"{list}, {who}, number of all", () => found.CountAsync(), found.GroupBy(_ => 1).Select(all => all.Count()));
            foreach (var offset in new[] { 0, 5000 })
                await measureAsync($"{list}, {who}, from {offset}", reader.SelectCards(found, readerId, offset, PageLimits.DefaultCount));
        }
    }

    private static MemberVisibility visibilityOf(AppDb db) => new(new CurrentMember(db), new TestAccounts(db), db);

    private static MemberFilter filterOf(AppDb db) => new(db, new TestSettings<ProfileSettings>(new()), new TestClock(now));

    private static MemberReader readerOf(AppDb db) =>
        new(db, visibilityOf(db), new TestAccounts(db), new TestSettings<ProfileSettings>(new()), new TestClock(now));

    private Task<int> measureAsync<T>(string name, IQueryable<T> query) =>
        measureAsync(name, async () => (await query.ToArrayAsync()).Length, query);

    /// <param name="name">For the file.</param>
    /// <param name="run">Runs the query, and gives the number of rows or of members.</param>
    /// <param name="query">For the plan.</param>
    private async Task<int> measureAsync(string name, Func<Task<int>> run, IQueryable query)
    {
        var rows = await run(); // the first one also reads from the disk and makes the plan
        var times = new List<TimeSpan>();
        for (var i = 0; i < 10; i++)
        {
            var start = Stopwatch.GetTimestamp();
            await run();
            times.Add(Stopwatch.GetElapsedTime(start));
        }
        times.Sort();
        _times.Add((name, times[0], times[5]));
        _plans.Append(CultureInfo.InvariantCulture, $"\n=== {name}: {rows} rows\n");
        await addPlanAsync(query);
        return rows;
    }

    // The fastest run counts: whatever else this computer does can only make a query slower. For MySQL and SQLite, the file has the times without a limit.
    private void assertAllWereFast()
    {
        if (type is InternalDbType.Postgres or InternalDbType.MsSql)
            Assert.That(_times.Skip(_judged).Where(t => t.Fastest >= limit).Select(t => $"{t.Name}: {t.Fastest.TotalMilliseconds:F0} ms"), Is.Empty);
    }

    private async Task addPlanAsync(IQueryable query)
    {
        await using var command = query.CreateDbCommand();
        if (command.Connection!.State != System.Data.ConnectionState.Open)
            await command.Connection.OpenAsync();
        if (type == InternalDbType.MsSql)
            await executeAsync("SET STATISTICS PROFILE ON");
        else
            command.CommandText = type switch
            {
                InternalDbType.Postgres => "EXPLAIN (ANALYZE, BUFFERS) ",
                InternalDbType.MySql => "EXPLAIN ANALYZE ",
                _ => "EXPLAIN QUERY PLAN "
            } + command.CommandText;
        await using (var reader = await command.ExecuteReaderAsync())
        {
            if (type == InternalDbType.MsSql)
                await reader.NextResultAsync(); // the rows of the query itself come first
            while (await reader.ReadAsync())
                _plans.AppendLine(type switch
                {
                    InternalDbType.MsSql => $"{reader["Rows"],8} rows {reader["Executes"],8} times  {reader["StmtText"]}",
                    InternalDbType.Sqlite => $"{reader["detail"]}",
                    _ => reader.GetString(0)
                });
        }
        if (type == InternalDbType.MsSql)
            await executeAsync("SET STATISTICS PROFILE OFF");

        async Task executeAsync(string sql)
        {
            await using var other = command.Connection!.CreateCommand();
            other.CommandText = sql;
            await other.ExecuteNonQueryAsync();
        }
    }

    private Member[] createMembers(Random random)
    {
        var otherCountries = Enum.GetValues<Country>().Where(c => c is not (LargeCountry or SmallCountry)).ToArray();
        return [.. Enumerable.Range(0, MemberCount).Select(i => new Member
        {
            Id = i switch { 0 => _caller, 1 => _finished, 3 => _popular, _ => Guid.CreateVersion7() },
            KnownAs = $"Member {i}",
            BirthDate = DateOnly.FromDateTime(now).AddYears(-18).AddDays(-random.Next(1, 50 * 365)),
            Gender = i < 2 || i % 2 == 0 ? Gender.Male : Gender.Female,
            City = "Somewhere",
            Country = i < LargeCountryCount ? LargeCountry : i < LargeCountryCount + SmallCountryCount ? SmallCountry : otherCountries[random.Next(20)],
            AboutMe = new string('x', 150),
            HeightCm = random.Next(150, 200),
            LookingFor = random.Next(5) is var choice and < 4 ? (LookingFor)choice : null,
            State = random.Next(100) == 0 ? MemberState.Suspended : MemberState.Active,
            MainPhotoId = random.Next(10) > 0 ? Guid.NewGuid() : null,
            CreatedAt = now.AddMinutes(-random.Next(2 * 365 * 24 * 60)),
            LastActiveAt = now.AddSeconds(-random.Next(200 * 24 * 60 * 60))
        })];
    }

    // Likes and passes of 30,000 people each, women first, except for some who were not active for long.
    private async Task saveChoicesAsync(Guid caller, Member[] members, int keep)
    {
        var women = members.Where(m => m.Gender == Gender.Female).OrderByDescending(m => m.LastActiveAt).ToArray();
        var left = women.Where(m => m.Country == LargeCountry).TakeLast(keep).Concat(women.TakeLast(keep)).Select(m => m.Id).ToHashSet();
        var chosen = women.Concat(members.Where(m => m.Gender == Gender.Male)).Where(m => !left.Contains(m.Id) && m.Id != caller).Take(2 * ChoiceCount).ToArray();
        await saveAsync(chosen.Take(ChoiceCount).Select(m => new MemberLike { SourceId = caller, TargetId = m.Id, CreatedAt = now }));
        await saveAsync(chosen.Skip(ChoiceCount).Select(m => new MemberPass { MemberId = caller, TargetId = m.Id, CreatedAt = now.AddDays(-1) }));
    }

    private async Task savePopularAsync(Member[] members)
    {
        Guid[] others = [_caller, _finished, _popular];
        var likers = members.Where(m => !others.Contains(m.Id)).Take(LikerCount).ToArray();
        await saveAsync(likers.Select((m, i) => new MemberLike { SourceId = m.Id, TargetId = _popular, CreatedAt = now.AddMinutes(-i) }));

        var liked = likers.Where((_, i) => i % 5 == 0);
        await saveAsync(liked.Select(m => new MemberLike { SourceId = _popular, TargetId = m.Id, CreatedAt = now }));
    }

    private async Task saveAsync(IEnumerable<object> rows)
    {
        foreach (var some in rows.Chunk(2000))
            await _database.SaveAsync(some);
    }

    // Everybody gets an account, and one of 50 is disabled. Then the engine counts its tables, as it does by itself after some time.
    private async Task finishAsync()
    {
        await using var db = _database.Open();
        db.Database.SetCommandTimeout(TimeSpan.FromMinutes(5));
        await TestAccounts.CreateTableAsync(db);
        await TestAccounts.DisableAsync(db, db.Members.Where(m => m.HeightCm == 170).Select(m => m.Id));
        await db.Database.ExecuteSqlRawAsync(type switch
        {
            InternalDbType.Postgres => "VACUUM ANALYZE",
            InternalDbType.MsSql => "EXEC sp_updatestats",
            InternalDbType.MySql => "ANALYZE TABLE Members, MemberInterests, MemberLikes, MemberPasses, MemberBlocks, TestAccounts",
            _ => "ANALYZE"
        });
    }
}
