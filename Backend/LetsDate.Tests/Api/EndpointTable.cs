using static LetsDate.Common.Authorization.Permission;
using static LetsDate.Tests.Api.NeededProfile;

namespace LetsDate.Tests.Api;

/// <summary>The API as it is meant to be. A new endpoint needs a line here, so nobody forgets to think about who may call it.</summary>
public static class EndpointTable
{
    public const string AnyId = "0193f000-0000-7000-8000-000000000001";

    /// <summary>Stands for a form with a file.</summary>
    public const string Picture = "a picture";

    /// <summary>Stands for a name that nothing has yet.</summary>
    public const string NewName = "{new}";

    // A new installation has both.
    private const string ShippedQuestionId = "01980000-0000-7000-8000-000100000001";
    private const string ShippedInterestId = "01980000-0000-7000-8000-000200000001";

    private const string Member = $$"""{"memberId":"{{AnyId}}"}""";
    private const string SendErrors = "NotFound, ConversationClosed, ChatNotAllowed, RateLimited, DailyLimitReached";

    public static IReadOnlyList<Endpoint> All { get; } =
    [
        new("GET", "/api/app", null, None, "200 AppInfoDTO"),

        new("GET", "/api/members", Public, Active, "200 PaginationDTOOfMemberCardDTO"),
        new("GET", "/api/members/{id}", Public, Active, "200 MemberDTO", "NotFound"),
        new("GET", "/api/members/me", Public, AlsoSuspended, "200 OwnMemberDTO"),
        new("PUT", "/api/members/me", Public, Active, "200 OwnMemberDTO", "ProfileChanged", """
            {"revision":0,"knownAs":"Ada","city":"Budapest","country":"HU","aboutMe":"","facts":{"heightCm":170,"work":null,"lookingFor":"LongTerm","languages":["hu","en"]}}
            """),
        new("PUT", "/api/members/me/answers", Public, Active, "200 OwnMemberDTO", "ProfileChanged",
            $$"""{"revision":0,"answers":[{"questionId":"{{ShippedQuestionId}}","answer":"The night train."}]}"""),
        new("PUT", "/api/members/me/interests", Public, Active, "200 OwnMemberDTO", Body: $$"""{"interestIds":["{{ShippedInterestId}}"]}"""),
        new("GET", "/api/members/me/export", Public, None, "200 application/zip"),
        new("GET", "/api/profile-catalog", Public, None, "200 ProfileCatalogDTO"),
        new("GET", "/api/admin/questions", ProfileCatalogAdmin, None, "200 AdminQuestionDTO[]"),
        new("POST", "/api/admin/questions", ProfileCatalogAdmin, None, "201 AdminQuestionDTO", Body: """{"text":"What makes you laugh?","enabled":true}"""),
        new("PUT", "/api/admin/questions/{id}", ProfileCatalogAdmin, None, "200 AdminQuestionDTO", "NotFound", """{"text":"What makes you laugh?","enabled":false}"""),
        new("GET", "/api/admin/interests", ProfileCatalogAdmin, None, "200 AdminInterestDTO[]"),
        new("POST", "/api/admin/interests", ProfileCatalogAdmin, None, "201 AdminInterestDTO", Body: $$"""{"name":"{{NewName}}","enabled":true}"""),
        new("PUT", "/api/admin/interests/{id}", ProfileCatalogAdmin, None, "200 AdminInterestDTO", "NotFound", """{"name":"Chess","enabled":false}"""),

        new("GET", "/api/discover", Public, Active, "200 MemberDTO[]"),
        new("POST", "/api/discover/passes", Public, Active, "204", "NotFound", Member),
        new("POST", "/api/discover/passes/undo", Public, Active, "204", Body: Member),
        new("GET", "/api/likes", Public, Active, "200 PaginationDTOOfLikedMemberDTO"),
        new("POST", "/api/likes", Public, Active, "200 LikeDTO", "NotFound", Member),
        new("POST", "/api/likes/remove", Public, Active, "204", Body: Member),

        new("POST", "/api/photos", Public, Active, "201 PhotoDTO", "PhotoLimitReached, FileTooLarge, NotAPicture, ServerBusy, FileStoreUnavailable", Picture),
        new("PUT", "/api/photos/order", Public, Active, "200 PhotoDTO[]", Body: $$"""{"photoIds":["{{AnyId}}"]}"""),
        new("DELETE", "/api/photos/{id}", Public, AlsoSuspended, "204", "NotFound"),
        new("GET", "/api/photos/{id}/{size}", Public, AlsoSuspended, "200 image/webp", "NotFound, FileStoreUnavailable"),
        new("GET", "/api/moderation/photos", PhotoModerator, None, "200 PaginationDTOOfModerationPhotoDTO"),
        new("GET", "/api/moderation/photos/{id}/{size}", PhotoModerator, None, "200 image/webp", "NotFound, FileStoreUnavailable"),
        new("POST", "/api/moderation/photos/{id}/approve", PhotoModerator, None, "204", "Forbidden, NotFound, AlreadySettled"),
        new("POST", "/api/moderation/photos/{id}/reject", PhotoModerator, None, "204", "Forbidden, NotFound", """{"reason":"Nobody is on it."}"""),

        new("GET", "/api/blocks", Public, Active, "200 PaginationDTOOfBlockedMemberDTO"),
        new("POST", "/api/blocks", Public, Active, "204", "NotFound", Member),
        new("POST", "/api/blocks/remove", Public, Active, "204", Body: Member),

        new("POST", "/api/reports", Public, Active, "200 ReportIdDTO, 201 ReportIdDTO", "NotFound, RateLimited",
            $$"""{"kind":"Member","memberId":"{{AnyId}}","reason":"Spam","text":"Sells something."}"""),
        new("GET", "/api/moderation/summary", PhotoModerator, None, "200 ModerationSummaryDTO"),
        new("GET", "/api/moderation/reports", Moderator, None, "200 PaginationDTOOfReportSummaryDTO"),
        new("GET", "/api/moderation/reports/{id}", Moderator, None, "200 ReportDTO", "NotFound"),
        new("GET", "/api/moderation/reports/{id}/picture/{size}", Moderator, None, "200 image/webp", "NotFound, FileStoreUnavailable"),
        new("POST", "/api/moderation/reports/{id}/close", Moderator, None, "204", "Forbidden, NotFound, AlreadySettled", """{"resolution":"Dismissed"}"""),
        new("GET", "/api/moderation/members", Moderator, None, "200 PaginationDTOOfModerationMemberCardDTO"),
        new("GET", "/api/moderation/members/{id}", Moderator, None, "200 ModerationMemberDTO", "NotFound"),
        new("POST", "/api/moderation/members/{id}/clear-texts", Moderator, None, "204", "Forbidden, NotFound"),
        new("PUT", "/api/moderation/members/{id}/suspended", Moderator, None, "204", "Forbidden, NotFound", """{"suspended":true,"reason":"Spam."}"""),

        new("GET", "/api/conversations", Public, Active, "200 PaginationDTOOfConversationDTO"),
        new("POST", "/api/conversations", Public, Active, "200 ConversationDTO", "NotFound", Member),
        new("GET", "/api/conversations/{id}", Public, Active, "200 ConversationDTO", "NotFound"),
        new("GET", "/api/conversations/{id}/messages", Public, Active, "200 MessagesPageDTO", "NotFound"),
        new("POST", "/api/conversations/{id}/messages", Public, Active, "200 MessageAckDTO", SendErrors,
            $$"""{"clientMessageId":"{{AnyId}}","text":"Hello 👋\nHow are you?"}"""),
        new("POST", "/api/conversations/{id}/pictures", Public, Active, "200 MessageAckDTO",
            $"{SendErrors}, FileTooLarge, NotAPicture, ServerBusy, FileStoreUnavailable", Picture),
        new("GET", "/api/conversations/{id}/messages/{messageId}/picture/{size}", Public, Active, "200 image/webp", "NotFound, FileStoreUnavailable"),
        new("PUT", "/api/conversations/{id}/delivered", Public, Active, "200 DeliveredMarkDTO", "NotFound", """{"upToSeq":1}"""),
        new("PUT", "/api/conversations/{id}/read", Public, Active, "200 ReadMarkDTO", "NotFound", """{"upToSeq":1}"""),
        new("DELETE", "/api/conversations/{id}/messages/{messageId}", Public, Active, "204", "NotFound"),
        new("GET", "/api/chat/sync", Public, Active, "200 SyncDTO")
    ];
}
