using CommonLibraries;
using LetsDate.Common.Settings;
using Microsoft.AspNetCore.Http;

namespace LetsDate.Common;

/// <summary>
/// Creates the errors of the API: <c>throw Errors.NotFound("There is no such member.")</c>. A message is always the same text. What a
/// person typed goes into the details, because messages are kept for administrators and details are not.
/// </summary>
public static class Errors
{
    /// <param name="details">What happened, only when <c>UseDetailedExceptions</c> allows it.</param>
    public static AppException Unexpected(object? details = null) =>
        new AppException<ErrorCode>(ErrorCode.Unexpected, details, "Something went wrong.", StatusCodes.Status500InternalServerError);

    /// <summary>For an endpoint that is described but does nothing yet.</summary>
    public static AppException NotBuiltYet() =>
        new AppException<ErrorCode>(ErrorCode.Unexpected, "LetsDate cannot do this yet.", StatusCodes.Status501NotImplemented);

    /// <param name="message">What is wrong with the input.</param>
    /// <param name="details">The fields and their messages, if there are any.</param>
    /// <param name="status">A more exact status, if there is one.</param>
    public static AppException InvalidInput(string message, object? details = null, int status = StatusCodes.Status400BadRequest) =>
        new AppException<ErrorCode>(ErrorCode.InvalidInput, details, message, status);

    /// <summary>For what only the database can tell about a field. The form is the one of every other wrong field.</summary>
    /// <param name="field">The name of the property.</param>
    /// <param name="message">What is wrong with it.</param>
    public static AppException InvalidField(string field, string message) =>
        InvalidInput("The input is not valid.", new Dictionary<string, string[]> { [field] = [message] });

    public static AppException LoginRequired() =>
        new AppException<ErrorCode>(ErrorCode.LoginRequired, "Log in first.", StatusCodes.Status401Unauthorized);

    public static AppException Forbidden() => forbidden(ErrorCode.Forbidden, "This is not allowed.");

    /// <summary>
    /// Also for a person or a thing that is there and hidden from the caller. The message must not tell the difference: somebody who was
    /// blocked would learn it that way.
    /// </summary>
    public static AppException NotFound(string message) =>
        new AppException<ErrorCode>(ErrorCode.NotFound, message, StatusCodes.Status404NotFound);

    // Members and photos

    /// <summary>The account has no profile yet, so it has no part in the pages of the members.</summary>
    public static AppException ProfileIncomplete() => forbidden(ErrorCode.ProfileIncomplete, "Complete your profile first.");

    public static AppException MemberSuspended() => forbidden(ErrorCode.MemberSuspended, "Your profile is suspended.");

    /// <summary>Younger than <see cref="MemberLimits.MinAge"/>.</summary>
    public static AppException MemberTooYoung() =>
        new AppException<ErrorCode>(ErrorCode.MemberTooYoung, "Members have to be 18 years old.", StatusCodes.Status400BadRequest);

    /// <summary>The page is older than the last time a moderator cleared the texts, and saving it would bring them back.</summary>
    public static AppException ProfileChanged() => conflict(ErrorCode.ProfileChanged, "The profile has changed. Load it again.");

    /// <summary>The member has <see cref="PhotoSettings.MaxPhotosPerMember"/> photos.</summary>
    public static AppException PhotoLimitReached() => conflict(ErrorCode.PhotoLimitReached, "There are as many photos as there can be.");

    /// <summary>The file has more bytes than <see cref="PhotoSettings.MaxUploadSize"/>.</summary>
    public static AppException FileTooLarge() =>
        new AppException<ErrorCode>(ErrorCode.FileTooLarge, "The file is too large.", StatusCodes.Status413PayloadTooLarge);

    /// <summary>The content is no JPEG, PNG or WebP, whatever the name of the file says.</summary>
    public static AppException NotAPicture() =>
        new AppException<ErrorCode>(ErrorCode.NotAPicture, "The file is no JPEG, PNG or WebP picture.", StatusCodes.Status400BadRequest);

    /// <summary>The server is busy with the pictures of others.</summary>
    public static AppException ServerBusy() =>
        new LimitReachedException(ErrorCode.ServerBusy, "Too many pictures are being processed.", PhotoLimits.RetryAfter);

    public static AppException FileStoreUnavailable() =>
        new AppException<ErrorCode>(ErrorCode.FileStoreUnavailable, "The file store does not answer.", StatusCodes.Status503ServiceUnavailable);

    // Conversations

    /// <summary>
    /// The same for a block, a suspension and a disabled account. The caller sees that the other one is out of reach, and not why.
    /// </summary>
    public static AppException ConversationClosed() => conflict(ErrorCode.ConversationClosed, "Nobody can write in this conversation.");

    /// <summary><see cref="ChatSettings.WhoMayWrite"/> asks for a like from both sides.</summary>
    public static AppException ChatNotAllowed() => forbidden(ErrorCode.ChatNotAllowed, "Only members who like each other can write.");

    /// <summary>The member sent <see cref="ChatSettings.MessagesPerMinute"/> messages in the last minute.</summary>
    /// <param name="retryAfter">The time until the oldest of them does not count any more.</param>
    public static AppException TooManyMessages(TimeSpan retryAfter) =>
        new LimitReachedException(ErrorCode.RateLimited, "Too many messages in a minute.", retryAfter);

    /// <summary>The member started <see cref="ChatSettings.NewConversationsPerDay"/> conversations in the last 24 hours.</summary>
    /// <param name="retryAfter">The time until the oldest of them does not count any more.</param>
    public static AppException DailyLimitReached(TimeSpan retryAfter) =>
        new LimitReachedException(ErrorCode.DailyLimitReached, "Too many new conversations in a day.", retryAfter);

    // Moderation

    /// <summary>The member sent <see cref="ReportLimits.MaxPerDay"/> reports in the last 24 hours.</summary>
    /// <param name="retryAfter">The time until the oldest of them does not count any more.</param>
    public static AppException TooManyReports(TimeSpan retryAfter) =>
        new LimitReachedException(ErrorCode.RateLimited, "Too many reports in a day.", retryAfter);

    /// <summary>Another moderator was faster and decided otherwise.</summary>
    public static AppException AlreadySettled() => conflict(ErrorCode.AlreadySettled, "Somebody else has settled this already.");

    private static AppException<ErrorCode> forbidden(ErrorCode code, string message) => new(code, message, StatusCodes.Status403Forbidden);

    private static AppException<ErrorCode> conflict(ErrorCode code, string message) => new(code, message, StatusCodes.Status409Conflict);
}
