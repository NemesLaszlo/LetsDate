using System.Diagnostics;
using System.Globalization;
using System.Linq.Expressions;
using System.Text;
using LetsDate.Database;
using LetsDate.Services.Members.Models.Blocks;
using LetsDate.Services.Members.Models.Discover;
using LetsDate.Services.Members.Models.Likes;
using LetsDate.Services.Members.Models.Members;
using LetsDate.Services.Members.Models.Profile;
using LetsDate.Tests.Infrastructure;
using Microsoft.EntityFrameworkCore;

namespace LetsDate.Tests.Tables;

/// <summary>
/// The list of members and Discover are fast enough with 100,000 members on PostgreSQL and SQL Server. This takes minutes, so it only runs with <c>LETSDATE_SPEED_TESTS=1</c>,
/// and on an engine other than SQLite also with <c>LETSDATE_LIVE_TESTS=1</c>. The file <c>member-list-&lt;engine&gt;.txt</c> next to the tests then has the time
/// and the plan of every query.
/// </summary>
[TestFixtureSource(typeof(TestEngines), nameof(TestEngines.All))]
public sealed class MemberListSpeedTests(DbType type)
{
    private const int MemberCount = 100_000;
    private const int LargeCountryCount = 30_000;
    private const int SmallCountryCount = 50;
    private const int ChoiceCount = 30_000;
    private const Country LargeCountry = Country.HU;
    private const Country SmallCountry = Country.LI;
    private static readonly TimeSpan limit = TimeSpan.FromMilliseconds(200);
    private static readonly DateTime now = TestRows.Now;

    private readonly StringBuilder _plans = new();
    private readonly List<(string Name, TimeSpan Fastest, TimeSpan Median)> _times = [];
    private TestEngineDatabase _database = null!;
    private Guid[] _interests = null!;

    // Both are men who like and passed 30,000 people each. The first one has some women left, the second one none.
    private readonly Guid _caller = Guid.NewGuid();
    private readonly Guid _finished = Guid.NewGuid();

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
        // Some block the caller, and the caller blocks others.
        await saveAsync(members.Skip(1000).Take(200).Select(m => new MemberBlock { BlockerId = _caller, BlockedId = m.Id, CreatedAt = now })
            .Concat(members.Skip(2000).Take(200).Select(m => new MemberBlock { BlockerId = m.Id, BlockedId = _caller, CreatedAt = now })));
        await finishAsync();
    }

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
        foreach (var (where, country) in new (string, Country?)[] { ("large country", LargeCountry), ("small country", SmallCountry), ("any country", null) })
        {
            var members = visibleMembers(db, _caller);
            if (country != null)
                members = members.Where(m => m.Country == country);
            var one = _interests[..1];
            var five = _interests[..5];
            var filters = new (string Name, IQueryable<Member> Members)[]
            {
                ("no filter", members), ("looking for", members.Where(m => m.LookingFor == LookingFor.LongTerm)),
                ("one interest", members.Where(m => db.MemberInterests.Any(i => i.MemberId == m.Id && one.Contains(i.InterestId)))),
                ("five interests", members.Where(m => db.MemberInterests.Any(i => i.MemberId == m.Id && five.Contains(i.InterestId))))
            };
            foreach (var (filter, found) in filters)
            {
                await measureAsync($"list, {where}, {filter}, number of all", found.GroupBy(_ => 1).Select(all => all.Count()));
                foreach (var offset in new[] { 0, 5000 })
                {
                    await measureAsync($"list, {where}, {filter}, last active, from {offset}",
                        cards(db, page(found.OrderByDescending(m => m.LastActiveAt).ThenByDescending(m => m.Id), offset)));
                    await measureAsync($"list, {where}, {filter}, created, from {offset}",
                        cards(db, page(found.OrderByDescending(m => m.CreatedAt).ThenByDescending(m => m.Id), offset)));
                }
            }
        }
        assertAllWereFast();
    }

    [Test]
    public async Task Discover_is_fast()
    {
        await using var db = _database.Open();
        foreach (var (who, caller, isAnybodyLeft) in new[] { ("some are left", _caller, true), ("nobody is left", _finished, false) })
            foreach (var (where, country) in new (string, Country?)[] { ("large country", LargeCountry), ("small country", SmallCountry), ("any country", null) })
            {
                var since = now.AddDays(-30);
                var chosen = db.MemberLikes.Where(l => l.SourceId == caller).Select(l => l.TargetId)
                    .Concat(db.MemberPasses.Where(p => p.MemberId == caller && p.CreatedAt > since).Select(p => p.TargetId));
                var members = visibleMembers(db, caller).Where(m => m.MainPhotoId != null && !chosen.Contains(m.Id));
                if (country != null)
                    members = members.Where(m => m.Country == country);
                // Everybody here is active, so the condition changes nothing in the order. But no index has this order, so the engine reads all members
                // who fit at once. Otherwise it reads an index until five are found, which it expects to be soon. For somebody who chose nearly
                // everybody that is the whole table, one look-up after the other, and SQL Server took seconds.
                var found = await measureAsync($"Discover, {where}, {who}",
                    members.OrderByDescending(m => m.State == MemberState.Active ? m.LastActiveAt : (DateTime?)null).ThenByDescending(m => m.Id).Take(5)
                        .Select(m => m.Id));
                if (country != SmallCountry)
                    Assert.That(found, Is.EqualTo(isAnybodyLeft ? 5 : 0), $"{where}, {who}");
            }
        assertAllWereFast();
    }

    // Who sees whom, as every list asks it. Of these, the women from 18 to 99, which is the widest search.
    private static IQueryable<Member> visibleMembers(AppDb db, Guid caller)
    {
        var (youngest, oldest) = (DateOnly.FromDateTime(now.AddYears(-18)), DateOnly.FromDateTime(now.AddYears(-100)));
        var enabled = db.Database.SqlQueryRaw<Account>("SELECT * FROM TestAccounts").Where(a => !a.Disabled);
        return db.Members.Join(enabled, m => m.Id, a => a.Id, (member, _) => member)
            .Where(m => m.State == MemberState.Active && m.Id != caller
                && !db.MemberBlocks.Any(b => b.BlockerId == caller && b.BlockedId == m.Id)
                && !db.MemberBlocks.Any(b => b.BlockerId == m.Id && b.BlockedId == caller)
                && m.Gender == Gender.Female && m.BirthDate <= youngest && m.BirthDate > oldest);
    }

    // Skip(offset) would be a parameter, and SQL Server would use the plan of the first page for all others. As a constant, each offset gets a
    // plan of its own.
    private static IQueryable<Member> page(IOrderedQueryable<Member> members, int offset)
    {
        Expression<Func<int>> constant = () => EF.Constant(offset);
        return members.Provider.CreateQuery<Member>(Expression.Call(typeof(Queryable), nameof(Queryable.Skip), [typeof(Member)], members.Expression,
            constant.Body)).Take(12);
    }

    private IQueryable<object> cards(AppDb db, IQueryable<Member> members) => members.Select(m => new
    {
        m.Id,
        m.KnownAs,
        m.BirthDate,
        m.City,
        m.Country,
        m.MainPhotoId,
        m.LastActiveAt,
        LikedByMe = db.MemberLikes.Any(l => l.SourceId == _caller && l.TargetId == m.Id)
    });

    private async Task<int> measureAsync<T>(string name, IQueryable<T> query)
    {
        var rows = (await query.ToArrayAsync()).Length; // the first one also reads from the disk and makes the plan
        var times = new List<TimeSpan>();
        for (var i = 0; i < 10; i++)
        {
            var start = Stopwatch.GetTimestamp();
            await query.ToArrayAsync();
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
        if (type is DbType.Postgres or DbType.SqlServer)
            Assert.That(_times.Where(t => t.Fastest >= limit).Select(t => $"{t.Name}: {t.Fastest.TotalMilliseconds:F0} ms"), Is.Empty);
    }

    private async Task addPlanAsync(IQueryable query)
    {
        await using var command = query.CreateDbCommand();
        if (command.Connection!.State != System.Data.ConnectionState.Open)
            await command.Connection.OpenAsync();
        if (type == DbType.SqlServer)
            await executeAsync("SET STATISTICS PROFILE ON");
        else
            command.CommandText = type switch
            {
                DbType.Postgres => "EXPLAIN (ANALYZE, BUFFERS) ",
                DbType.MySql => "EXPLAIN ANALYZE ",
                _ => "EXPLAIN QUERY PLAN "
            } + command.CommandText;
        await using (var reader = await command.ExecuteReaderAsync())
        {
            if (type == DbType.SqlServer)
                await reader.NextResultAsync(); // the rows of the query itself come first
            while (await reader.ReadAsync())
                _plans.AppendLine(type switch
                {
                    DbType.SqlServer => $"{reader["Rows"],8} rows {reader["Executes"],8} times  {reader["StmtText"]}",
                    DbType.Sqlite => $"{reader["detail"]}",
                    _ => reader.GetString(0)
                });
        }
        if (type == DbType.SqlServer)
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
            Id = i == 0 ? _caller : i == 1 ? _finished : Guid.CreateVersion7(),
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

    private async Task saveAsync(IEnumerable<object> rows)
    {
        foreach (var some in rows.Chunk(2000))
            await _database.SaveAsync(some);
    }

    // A stand-in for the table of the accounts, in which one of 50 is disabled. Then the engine counts its tables, as it does by itself after some time.
    private async Task finishAsync()
    {
        await using var db = _database.Open();
        db.Database.SetCommandTimeout(TimeSpan.FromMinutes(5));
        var statements = type switch
        {
            DbType.Postgres => (string[])
            [
                """CREATE TABLE TestAccounts AS SELECT "Id", "HeightCm" = 170 AS "Disabled" FROM "Members" """,
                """ALTER TABLE TestAccounts ADD PRIMARY KEY ("Id")""",
                "VACUUM ANALYZE"
            ],
            DbType.SqlServer =>
            [
                "SELECT Id, CAST(IIF(HeightCm = 170, 1, 0) AS bit) AS Disabled INTO TestAccounts FROM Members",
                "ALTER TABLE TestAccounts ADD PRIMARY KEY (Id)",
                "EXEC sp_updatestats"
            ],
            DbType.MySql =>
            [
                "CREATE TABLE TestAccounts AS SELECT Id, HeightCm = 170 AS Disabled FROM Members",
                "ALTER TABLE TestAccounts ADD PRIMARY KEY (Id)",
                "ANALYZE TABLE Members, MemberInterests, MemberLikes, MemberPasses, MemberBlocks, TestAccounts"
            ],
            _ =>
            [
                "CREATE TABLE TestAccounts (Id TEXT PRIMARY KEY, Disabled INTEGER NOT NULL)",
                "INSERT INTO TestAccounts SELECT Id, HeightCm = 170 FROM Members",
                "ANALYZE"
            ]
        };
        foreach (var statement in statements)
            await db.Database.ExecuteSqlRawAsync(statement);
    }

    private sealed record Account(Guid Id, bool Disabled);
}
