namespace LetsDate.Services.Members.Services.Members;

/// <summary>What an account is among the members.</summary>
public enum MemberStatus
{
    /// <summary>
    /// The account has no profile: the first administrator, somebody who came with a login of Microsoft or Google, or an account that was
    /// deleted a moment ago. Nobody finds it, and it sees nobody.
    /// </summary>
    NoProfile,

    Active,

    /// <summary>A moderator suspended the member. They can read why, download their data and leave.</summary>
    Suspended
}
