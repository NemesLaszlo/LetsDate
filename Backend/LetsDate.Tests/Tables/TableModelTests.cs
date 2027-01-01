using LetsDate.Common.Settings;
using LetsDate.Database;
using LetsDate.Services.Safety.Models.Reports;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Metadata;

namespace LetsDate.Tests.Tables;

/// <summary>What the tables look like. The migrations fit them, which <see cref="DatabaseTests"/> checks.</summary>
[TestFixture(InternalDbType.Sqlite, "Data Source=x.db")]
[TestFixture(InternalDbType.Postgres, "Host=x")]
[TestFixture(InternalDbType.MsSql, "Server=x")]
[TestFixture(InternalDbType.MySql, "Server=x")]
[Parallelizable(ParallelScope.All)]
public sealed class TableModelTests(InternalDbType type, string connection)
{
    private IReadOnlyList<IEntityType> _tables = null!;

    [OneTimeSetUp]
    public void Read()
    {
        using var db = AppDbFactory.Create(new(type, connection, null));
        _tables = [.. db.GetService<IDesignTimeModel>().Model.GetEntityTypes()];
    }

    [Test]
    public void Every_table_has_its_key() => Assert.That(_tables.Select(t => $"{t.GetTableName()}: {names(t.FindPrimaryKey()!.Properties)}"), Is.EquivalentTo(new[]
    {
        "JobRuns: Job", "Members: Id", "Questions: Id", "MemberAnswers: MemberId, Position", "Interests: Id", "MemberInterests: MemberId, InterestId",
        "Photos: Id", "MemberLikes: SourceId, TargetId", "MemberPasses: MemberId, TargetId", "MemberBlocks: BlockerId, BlockedId", "FileCleanups: Id",
        "Conversations: Id", "ConversationMembers: ConversationId, MemberId", "Messages: Id", "Reports: Id"
    }));

    [Test]
    public void Every_table_has_its_indexes() => Assert.That(_tables.SelectMany(t => t.GetIndexes())
        .Select(i => $"{i.DeclaringEntityType.GetTableName()}: {names(i.Properties)}{(i.IsUnique ? " (unique)" : "")}"), Is.EquivalentTo(new[]
    {
        "Members: Country, Gender, BirthDate", "Members: LastActiveAt, Id, Gender, Country, BirthDate, State, LookingFor, MainPhotoId",
        "Members: CreatedAt, Id, Gender, Country, BirthDate, State, LookingFor",
        "MemberAnswers: MemberId, QuestionId (unique)", "Interests: NameKey (unique)", "MemberInterests: InterestId, MemberId",
        "Photos: MemberId, Position", "Photos: State, CreatedAt",
        "MemberLikes: TargetId, CreatedAt", "MemberPasses: CreatedAt", "MemberBlocks: BlockedId",
        "Conversations: MemberLowId, MemberHighId (unique)", "ConversationMembers: MemberId, LastMessageAt",
        "Messages: ConversationId, Seq (unique)", "Messages: ConversationId, SenderId, ClientMessageId (unique)", "Messages: SenderId, CreatedAt",
        "Reports: ReporterId, TargetKey (unique)", "Reports: State, CreatedAt", "Reports: ReportedMemberId",
        // Entity Framework adds these for the foreign keys.
        "MemberAnswers: QuestionId", "MemberPasses: TargetId", "Conversations: MemberHighId", "ConversationMembers: OtherMemberId"
    }));

    [Test]
    public void Every_table_refers_to_what_it_needs() => Assert.That(_tables.SelectMany(t => t.GetForeignKeys())
        .Select(f => $"{f.DeclaringEntityType.GetTableName()}: {names(f.Properties)} -> {f.PrincipalEntityType.GetTableName()}"), Is.EquivalentTo(new[]
    {
        "MemberAnswers: MemberId -> Members", "MemberAnswers: QuestionId -> Questions",
        "MemberInterests: MemberId -> Members", "MemberInterests: InterestId -> Interests", "Photos: MemberId -> Members",
        "MemberLikes: SourceId -> Members", "MemberLikes: TargetId -> Members", "MemberPasses: MemberId -> Members", "MemberPasses: TargetId -> Members",
        "MemberBlocks: BlockerId -> Members", "MemberBlocks: BlockedId -> Members",
        "Conversations: MemberLowId -> Members", "Conversations: MemberHighId -> Members",
        "ConversationMembers: ConversationId -> Conversations", "ConversationMembers: MemberId -> Members", "ConversationMembers: OtherMemberId -> Members",
        "Messages: ConversationId -> Conversations", "Messages: SenderId -> Members",
        "Reports: ReporterId -> Members", "Reports: ReportedMemberId -> Members"
    }));

    [Test]
    public void No_row_takes_others_along_when_it_is_deleted() =>
        Assert.That(_tables.SelectMany(t => t.GetForeignKeys()).Select(f => f.DeleteBehavior), Has.All.EqualTo(DeleteBehavior.NoAction));

    [Test]
    public void The_database_command_can_copy_every_table()
    {
        // It copies with the properties of the classes and with the old keys.
        var columns = _tables.SelectMany(t => t.GetProperties()).ToArray();
        Assert.That(columns.Where(p => p.IsShadowProperty()).Select(nameOf), Is.Empty);
        Assert.That(columns.Where(p => p.ValueGenerated != ValueGenerated.Never).Select(nameOf), Is.Empty);
    }

    [Test]
    public void Every_text_has_a_length_and_every_name_of_an_enum_fits()
    {
        var columns = _tables.SelectMany(t => t.GetProperties())
            .Select(p => (Name: nameOf(p), Type: Nullable.GetUnderlyingType(p.ClrType) ?? p.ClrType, Length: p.GetMaxLength())).ToArray();
        Assert.That(columns.Where(c => (c.Type == typeof(string) || c.Type.IsEnum) && c.Length == null).Select(c => c.Name),
            Is.EqualTo(new[] { $"{nameof(Report)}.{nameof(Report.Snapshot)}" }));
        var enums = columns.Where(c => c.Type.IsEnum).ToArray();
        Assert.That(enums, Has.Length.EqualTo(15));
        Assert.That(enums.Where(c => Enum.GetNames(c.Type).Max(name => name.Length) > c.Length).Select(c => c.Name), Is.Empty);
    }

    private static string names(IEnumerable<IReadOnlyProperty> properties) => string.Join(", ", properties.Select(p => p.Name));

    private static string nameOf(IReadOnlyProperty property) => $"{property.DeclaringType.ClrType.Name}.{property.Name}";
}
