using LetsDate.Services.App.Models.Jobs;
using LetsDate.Services.Chat.Models.Conversations;
using LetsDate.Services.Chat.Models.Messages;
using LetsDate.Services.Members.Models.Blocks;
using LetsDate.Services.Members.Models.CleanUp;
using LetsDate.Services.Members.Models.Discover;
using LetsDate.Services.Members.Models.Likes;
using LetsDate.Services.Members.Models.Members;
using LetsDate.Services.Members.Models.Photos;
using LetsDate.Services.Members.Models.Profile;
using LetsDate.Services.Safety.Models.Reports;

namespace LetsDate.Tests.Tables;

/// <summary>Rows that are valid. A test changes only what it is about.</summary>
internal static class TestRows
{
    public static readonly DateTime Now = new(2026, 12, 28, 12, 0, 0, DateTimeKind.Utc);

    public static Member Member(Guid? id = null) => new()
    {
        Id = id ?? Guid.NewGuid(),
        KnownAs = "Zoë",
        BirthDate = new(1996, 2, 29),
        Gender = Gender.Female,
        City = "Győr",
        Country = Country.HU,
        CreatedAt = Now,
        LastActiveAt = Now
    };

    public static Question Question() => new() { Text = "A place where I can think", Enabled = true, CreatedAt = Now };

    public static MemberAnswer Answer(Member member, Question question, int position) => new()
    {
        MemberId = member.Id,
        Position = position,
        QuestionId = question.Id,
        QuestionText = question.Text,
        Answer = "The night train."
    };

    public static Interest Interest(string? name = null)
    {
        name ??= $"{Guid.NewGuid():N}";
        return new() { Name = name, NameKey = Services.Members.Models.Profile.Interest.KeyOf(name), Enabled = true };
    }

    public static Photo Photo(Member member, int position = 0) => new()
    {
        MemberId = member.Id,
        Position = position,
        State = PhotoState.Approved,
        Size = 1080,
        CreatedAt = Now
    };

    public static MemberLike Like(Member source, Member target) => new() { SourceId = source.Id, TargetId = target.Id, CreatedAt = Now };

    public static MemberPass Pass(Member member, Member target) => new() { MemberId = member.Id, TargetId = target.Id, CreatedAt = Now };

    public static MemberBlock Block(Member blocker, Member blocked) => new() { BlockerId = blocker.Id, BlockedId = blocked.Id, CreatedAt = Now };

    public static Conversation Conversation(Member one, Member other)
    {
        var oneIsLow = one.Id.CompareTo(other.Id) < 0;
        return new() { MemberLowId = oneIsLow ? one.Id : other.Id, MemberHighId = oneIsLow ? other.Id : one.Id, CreatedAt = Now };
    }

    public static ConversationMember ConversationMember(Conversation conversation, Member member, Member other) =>
        new() { ConversationId = conversation.Id, MemberId = member.Id, OtherMemberId = other.Id };

    public static Message Message(Conversation conversation, Member sender, long seq, Guid? clientMessageId = null) => new()
    {
        ConversationId = conversation.Id,
        Seq = seq,
        SenderId = sender.Id,
        ClientMessageId = clientMessageId ?? Guid.NewGuid(),
        Kind = MessageKind.Text,
        Text = "Hello",
        CreatedAt = Now
    };

    public static Report Report(Member? reporter, Member reported) => new()
    {
        ReporterId = reporter?.Id,
        ReportedMemberId = reported.Id,
        Kind = ReportKind.Member,
        TargetKey = $"member:{reported.Id}",
        Reason = ReportReason.Spam,
        CreatedAt = Now
    };

    /// <summary>A row for each table. They belong together.</summary>
    public static object[] OneOfEach()
    {
        var (one, other, question, interest) = (Member(), Member(), Question(), Interest());
        var conversation = Conversation(one, other);
        return
        [
            one, other, question, Answer(one, question, 0), interest, new MemberInterest { MemberId = one.Id, InterestId = interest.Id }, Photo(one),
            Like(one, other), Pass(one, other), Block(one, other), new FileCleanup { Path = $"photos/{one.Id}", CreatedAt = Now },
            conversation, ConversationMember(conversation, one, other), Message(conversation, one, 1), Report(one, other),
            new JobRun { Job = $"{Guid.NewGuid()}", LastClaim = Now }
        ];
    }
}
