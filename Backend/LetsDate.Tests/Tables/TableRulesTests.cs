using System.Data.Common;
using LetsDate.Common.Settings;
using LetsDate.Database;
using LetsDate.Services.Chat.Models.Conversations;
using LetsDate.Services.Members.Models.Members;
using LetsDate.Services.Members.Models.Profile;
using LetsDate.Services.Safety.Models.Reports;
using LetsDate.Tests.Infrastructure;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Metadata;

namespace LetsDate.Tests.Tables;

/// <summary>What the database itself does, whatever goes wrong in the code.</summary>
[TestFixtureSource(typeof(TestEngines), nameof(TestEngines.All))]
[Parallelizable(ParallelScope.Self)]
public sealed class TableRulesTests(InternalDbType type)
{
    private readonly Member _one = TestRows.Member();
    private readonly Member _other = TestRows.Member();
    private TestEngineDatabase _database = null!;
    private Conversation _conversation = null!;

    [OneTimeSetUp]
    public async Task Migrate()
    {
        _database = new TestEngineDatabase(type);
        await _database.MigrateAsync();
        _conversation = TestRows.Conversation(_one, _other);
        await _database.SaveAsync(_one, _other, _conversation);
    }

    [OneTimeTearDown]
    public async Task Delete()
    {
        if (_database != null) // null when this engine is left out
            await _database.DisposeAsync();
    }

    [Test]
    public async Task Every_unique_rule_refuses_a_second_row()
    {
        // Two calls give rows that are the same in these columns and in no other unique ones.
        var (member, question, interest, clientMessageId) = (TestRows.Member(), TestRows.Question(), TestRows.Interest(), Guid.NewGuid());
        var (seq, position) = (100, 10);
        await _database.SaveAsync(member, question, interest);
        var rows = new Dictionary<string, Func<Task<object>>>
        {
            ["Interests: NameKey"] = () => done(TestRows.Interest("Pottery")),
            ["MemberAnswers: MemberId, Position"] = async () => TestRows.Answer(member, await newQuestionAsync(), 0),
            ["MemberAnswers: MemberId, QuestionId"] = () => done(TestRows.Answer(member, question, position++)),
            ["MemberInterests: MemberId, InterestId"] = () => done(new MemberInterest { MemberId = member.Id, InterestId = interest.Id }),
            ["MemberLikes: SourceId, TargetId"] = () => done(TestRows.Like(_one, _other)),
            ["MemberPasses: MemberId, TargetId"] = () => done(TestRows.Pass(_one, _other)),
            ["MemberBlocks: BlockerId, BlockedId"] = () => done(TestRows.Block(_one, _other)),
            ["Conversations: MemberLowId, MemberHighId"] = () => done(TestRows.Conversation(_one, member)),
            ["ConversationMembers: ConversationId, MemberId"] = () => done(TestRows.ConversationMember(_conversation, _one, _other)),
            ["Messages: ConversationId, Seq"] = () => done(TestRows.Message(_conversation, _one, 1)),
            ["Messages: ConversationId, SenderId, ClientMessageId"] = () => done(TestRows.Message(_conversation, _one, seq++, clientMessageId)),
            ["Reports: ReporterId, TargetKey"] = () => done(TestRows.Report(_one, _other))
        };
        var pairs = tables().Select(t => t.FindPrimaryKey()!).Where(k => k.Properties.Count > 1).Select(k => (k.DeclaringEntityType, k.Properties));
        var unique = tables().SelectMany(t => t.GetIndexes()).Where(i => i.IsUnique).Select(i => (i.DeclaringEntityType, i.Properties));
        Assert.That(rows.Keys, Is.EquivalentTo(pairs.Concat(unique)
            .Select(k => $"{k.DeclaringEntityType.GetTableName()}: {string.Join(", ", k.Properties.Select(p => p.Name))}")), "a new rule needs a line here");
        Assert.Multiple(() =>
        {
            foreach (var (rule, row) in rows)
            {
                Assert.That(saveAsync, Throws.Nothing, rule);
                Assert.That(saveAsync, Throws.TypeOf<DbUpdateException>().With.InnerException.Message.Contains("unique").IgnoreCase
                    .Or.InnerException.Message.Contains("duplicate").IgnoreCase, rule);

                async Task saveAsync() => await _database.SaveAsync(await row());
            }
        });

        static Task<object> done(object row) => Task.FromResult(row);

        async Task<Question> newQuestionAsync()
        {
            var added = TestRows.Question();
            await _database.SaveAsync(added);
            return added;
        }
    }

    [Test]
    public async Task Every_check_refuses_a_wrong_number()
    {
        var (one, other, question) = (TestRows.Member(), TestRows.Member(), TestRows.Question());
        var conversation = TestRows.Conversation(one, other);
        await _database.SaveAsync(one, other, question, TestRows.Answer(one, question, 0), TestRows.Photo(one), conversation,
            TestRows.ConversationMember(conversation, one, other), TestRows.Message(conversation, one, 1));
        var changes = new Dictionary<string, Func<AppDb, Task<int>>>
        {
            ["CK_MemberAnswers_Position"] = db => db.MemberAnswers.ExecuteUpdateAsync(s => s.SetProperty(a => a.Position, a => a.Position - 100)),
            ["CK_Photos_Position"] = db => db.Photos.ExecuteUpdateAsync(s => s.SetProperty(p => p.Position, -1)),
            ["CK_Photos_Size"] = db => db.Photos.ExecuteUpdateAsync(s => s.SetProperty(p => p.Size, 0)),
            ["CK_Conversations_LastSeq"] = db => db.Conversations.ExecuteUpdateAsync(s => s.SetProperty(c => c.LastSeq, -1)),
            ["CK_ConversationMembers_UnreadCount"] = db => db.ConversationMembers.ExecuteUpdateAsync(s => s.SetProperty(m => m.UnreadCount, m => m.UnreadCount - 1)),
            ["CK_Messages_Seq"] = db => db.Messages.ExecuteUpdateAsync(s => s.SetProperty(m => m.Seq, m => m.Seq - 1000))
        };
        Assert.That(changes.Keys, Is.EquivalentTo(tables().SelectMany(t => t.GetCheckConstraints()).Select(c => c.ModelName)), "a new rule needs a line here");
        Assert.Multiple(() =>
        {
            foreach (var (rule, change) in changes)
                Assert.That(async () =>
                {
                    await using var db = _database.Open();
                    await change(db);
                }, Throws.InstanceOf<DbException>().With.Message.Contains(rule), rule);
        });
    }

    [Test]
    public async Task Reports_of_deleted_accounts_about_one_member_can_stay()
    {
        var reported = TestRows.Member();
        await _database.SaveAsync(reported, TestRows.Report(null, reported), TestRows.Report(null, reported));
        await using var db = _database.Open();
        Assert.That(await db.Reports.CountAsync(r => r.ReportedMemberId == reported.Id), Is.EqualTo(2));
    }

    [Test]
    public async Task Names_that_differ_by_an_accent_are_two_interests_and_those_that_differ_by_case_are_one()
    {
        await _database.SaveAsync(TestRows.Interest("Pate"), TestRows.Interest("Pâté"));
        Assert.That(() => _database.SaveAsync(TestRows.Interest(" pate ")), Throws.TypeOf<DbUpdateException>());
        // The same word, once with letters that have an accent and once with accents that follow a letter.
        Assert.That(() => _database.SaveAsync(TestRows.Interest("Pâté".Normalize(System.Text.NormalizationForm.FormD))), Throws.TypeOf<DbUpdateException>());
    }

    [Test]
    public async Task A_member_with_anything_left_cannot_be_deleted()
    {
        var (one, other) = (TestRows.Member(), TestRows.Member());
        await _database.SaveAsync(one, other, TestRows.Pass(one, other));
        await using var db = _database.Open();
        Assert.That(() => db.Members.Where(m => m.Id == other.Id).ExecuteDeleteAsync(), Throws.InstanceOf<DbException>());
        await db.MemberPasses.Where(p => p.TargetId == other.Id).ExecuteDeleteAsync();
        Assert.That(await db.Members.Where(m => m.Id == other.Id).ExecuteDeleteAsync(), Is.EqualTo(1));
    }

    [Test]
    public async Task The_main_photo_and_a_reported_photo_can_be_deleted()
    {
        var member = TestRows.Member();
        var photo = TestRows.Photo(member);
        member.MainPhotoId = photo.Id;
        var report = TestRows.Report(null, member);
        report.PhotoId = photo.Id;
        await _database.SaveAsync(member, photo, report);
        await using var db = _database.Open();
        Assert.That(await db.Photos.Where(p => p.Id == photo.Id).ExecuteDeleteAsync(), Is.EqualTo(1));
    }

    [Test]
    public async Task Every_column_gives_back_what_was_saved()
    {
        var rows = TestRows.OneOfEach();
        await using var db = _database.Open();
        Assert.That(rows.Select(r => r.GetType()).Distinct(), Is.EquivalentTo(tables().Select(t => t.ClrType)), "a new table needs a row here");
        var saved = rows.Select(db.Entry).ToArray();
        foreach (var value in saved.SelectMany(row => row.Properties).Where(value => !value.Metadata.IsKey()))
            if (value.Metadata.ClrType == typeof(string))
                value.CurrentValue = fullOfEmoji(value.Metadata.GetMaxLength() ?? 100_000);
            else if (value.Metadata.ClrType == typeof(DateTime) || value.Metadata.ClrType == typeof(DateTime?))
                value.CurrentValue = TestRows.Now.AddTicks(1234567);
        foreach (var row in saved)
            row.State = EntityState.Added;
        await db.SaveChangesAsync();
        await using var again = _database.Open();
        foreach (var row in saved)
        {
            var read = await again.FindAsync(row.Metadata.ClrType, [.. row.Metadata.FindPrimaryKey()!.Properties.Select(p => row.Property(p).CurrentValue)]);
            foreach (var value in row.Properties.Where(value => !value.Metadata.IsKey()))
            {
                var expected = value.CurrentValue is DateTime ? TestRows.Now.AddTicks(1234560) : value.CurrentValue; // cut to microseconds
                var actual = again.Entry(read!).Property(value.Metadata.Name).CurrentValue;
                Assert.That(actual, Is.EqualTo(expected), $"{row.Metadata.ClrType.Name}.{value.Metadata.Name}");
                if (actual is DateTime time)
                    Assert.That(time.Kind, Is.EqualTo(DateTimeKind.Utc));
            }
        }
    }

    [Test]
    public async Task An_enum_is_stored_by_its_name()
    {
        var report = TestRows.Report(null, _one);
        await _database.SaveAsync(report);
        await using var db = _database.Open();
        var stored = await db.Reports.Where(r => r.Id == report.Id).Select(r => new { Kind = (string)(object)r.Kind, State = (string)(object)r.State }).SingleAsync();
        Assert.That((stored.Kind, stored.State), Is.EqualTo((nameof(ReportKind.Member), nameof(ReportState.Open))));
    }

    [Test]
    public async Task A_new_installation_has_the_questions_and_interests()
    {
        await using var db = _database.Open();
        var questionIds = Enumerable.Range(0, ShippedProfileCatalog.Questions.Length).Select(ShippedProfileCatalog.QuestionId).ToArray();
        var questions = await db.Questions.Where(q => questionIds.Contains(q.Id)).OrderBy(q => q.CreatedAt).ThenBy(q => q.Id).ToArrayAsync();
        Assert.That(questions.Select(q => (q.Id, q.Text, q.Enabled)), Is.EqualTo(ShippedProfileCatalog.Questions.Select((text, i) => (questionIds[i], text, true))));
        var interestIds = Enumerable.Range(0, ShippedProfileCatalog.Interests.Length).Select(ShippedProfileCatalog.InterestId).ToArray();
        var interests = await db.Interests.Where(i => interestIds.Contains(i.Id)).ToArrayAsync();
        Assert.That(interests.Select(i => (i.Id, i.Name, i.NameKey, i.Enabled)),
            Is.EquivalentTo(ShippedProfileCatalog.Interests.Select((name, i) => (interestIds[i], name, Interest.KeyOf(name), true))));
        Assert.That((questions.Length, interests.Length), Is.EqualTo((20, 40)));
    }

    // As long as the column allows. The limits count an emoji as two characters, as browsers do.
    private static string fullOfEmoji(int length) => string.Concat(Enumerable.Repeat("👋", length / 2)) + (length % 2 == 1 ? "é" : "");

    private IReadOnlyList<IEntityType> tables()
    {
        using var db = _database.Open();
        // The model of the running application leaves out the check constraints.
        return [.. db.GetService<IDesignTimeModel>().Model.GetEntityTypes()];
    }
}
