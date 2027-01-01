namespace LetsDate.Services.Chat.Models.Live;

/// <summary>Why the server ends a connection for good. The names are those of the errors.</summary>
public enum ClosingReason
{
    ProfileIncomplete,
    MemberSuspended
}
