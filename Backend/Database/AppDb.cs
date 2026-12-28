using System.Text.RegularExpressions;
using CommonLibraries;
using LetsDate.Services.App;
using LetsDate.Services.App.Models.Jobs;
using LetsDate.Services.Chat;
using LetsDate.Services.Chat.Models.Conversations;
using LetsDate.Services.Chat.Models.Messages;
using LetsDate.Services.Members;
using LetsDate.Services.Members.Models.Blocks;
using LetsDate.Services.Members.Models.CleanUp;
using LetsDate.Services.Members.Models.Discover;
using LetsDate.Services.Members.Models.Likes;
using LetsDate.Services.Members.Models.Members;
using LetsDate.Services.Members.Models.Photos;
using LetsDate.Services.Members.Models.Profile;
using LetsDate.Services.Safety;
using LetsDate.Services.Safety.Models.Reports;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Storage;

namespace LetsDate.Database;

/// <summary>
/// The tables of the application. Each service brings its own and an interface for them. The class for each engine below only
/// separates the migrations.
/// </summary>
/// <remarks>
/// No row takes rows of another table along when it is deleted. SQL Server refuses two such ways to one table, and most rows here also have
/// files. The code deletes in the right order, and the database refuses when it forgets a table.
/// </remarks>
public abstract partial class AppDb(DbContextOptions options) : AppDbContext(options), IJobRunDbContext, IMembersDbContext, IChatDbContext,
    ISafetyDbContext
{
    // Longer than every name of an enum, so a new value needs no migration. A test compares them.
    private const int EnumLength = 30;

    public DbSet<JobRun> JobRuns => Set<JobRun>();

    public DbSet<Member> Members => Set<Member>();

    public DbSet<Question> Questions => Set<Question>();

    public DbSet<MemberAnswer> MemberAnswers => Set<MemberAnswer>();

    public DbSet<Interest> Interests => Set<Interest>();

    public DbSet<MemberInterest> MemberInterests => Set<MemberInterest>();

    public DbSet<Photo> Photos => Set<Photo>();

    public DbSet<MemberLike> MemberLikes => Set<MemberLike>();

    public DbSet<MemberPass> MemberPasses => Set<MemberPass>();

    public DbSet<MemberBlock> MemberBlocks => Set<MemberBlock>();

    public DbSet<FileCleanup> FileCleanups => Set<FileCleanup>();

    public DbSet<Conversation> Conversations => Set<Conversation>();

    public DbSet<ConversationMember> ConversationMembers => Set<ConversationMember>();

    public DbSet<Message> Messages => Set<Message>();

    public DbSet<Report> Reports => Set<Report>();

    /// <summary>
    /// The collation that compares texts character by character. With the usual ones, MySQL finds "Zoe" in "Zoë", and each engine sorts names in
    /// an order of its own. Null when the engine compares like this anyway.
    /// </summary>
    protected abstract string? ExactCollation { get; }

    protected override void ConfigureConventions(ModelConfigurationBuilder configurationBuilder)
    {
        configurationBuilder.Properties<DateTime>().HaveConversion<UtcConverter>();
        // By name, so a new value in the middle of an enum does not change what the old rows mean, and people can read the tables.
        configurationBuilder.Properties<Enum>().HaveConversion<string>().HaveMaxLength(EnumLength);
    }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);
        modelBuilder.Entity<Member>().Property(m => m.SearchName).UseCollation(ExactCollation);
        // The tables write their rules as "[Position] >= 0". Entity Framework hands such a text to the database as it is, and each engine has
        // its own marks around a name.
        var sql = Database.GetService<ISqlGenerationHelper>();
        foreach (var table in modelBuilder.Model.GetEntityTypes())
            foreach (var rule in table.GetCheckConstraints().ToArray())
            {
                table.RemoveCheckConstraint(rule.ModelName);
                table.AddCheckConstraint(rule.ModelName, columnName().Replace(rule.Sql, name => sql.DelimitIdentifier(name.Groups[1].Value)));
            }
    }

    [GeneratedRegex(@"\[(\w+)\]")]
    private static partial Regex columnName();
}

public class SqliteDb(DbContextOptions<SqliteDb> options) : AppDb(options)
{
    protected override string? ExactCollation => null;
}

public class PostgresDb(DbContextOptions<PostgresDb> options) : AppDb(options)
{
    protected override string ExactCollation => "C";
}

public class SqlServerDb(DbContextOptions<SqlServerDb> options) : AppDb(options)
{
    protected override string ExactCollation => "Latin1_General_100_BIN2";
}

public class MySqlDb(DbContextOptions<MySqlDb> options) : AppDb(options)
{
    protected override string ExactCollation => "utf8mb4_bin";
}
