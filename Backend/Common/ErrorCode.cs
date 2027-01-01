namespace LetsDate.Common;

/// <summary>
/// The errors that a caller can tell apart. The frontend chooses its text by them, so a name stays for good. Each has a method in
/// <see cref="Errors"/>.
/// </summary>
public enum ErrorCode
{
    Unexpected,
    InvalidInput,
    LoginRequired,
    Forbidden,

    /// <summary>Also for what the caller may not see, so that nobody learns what there is.</summary>
    NotFound,

    // Members and photos
    ProfileIncomplete,
    MemberSuspended,
    MemberTooYoung,

    /// <summary>Load the profile again before you save it.</summary>
    ProfileChanged,

    PhotoLimitReached,
    FileTooLarge,
    NotAPicture,
    ServerBusy,
    FileStoreUnavailable,

    // Conversations
    ConversationClosed,
    ChatNotAllowed,
    RateLimited,
    DailyLimitReached,

    // Moderation
    AlreadySettled
}
