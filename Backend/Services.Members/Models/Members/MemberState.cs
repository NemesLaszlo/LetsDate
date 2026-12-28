namespace LetsDate.Services.Members.Models.Members;

/// <summary>Whether a member can take part. The names are stored, so an old one keeps its name for good.</summary>
public enum MemberState
{
    Active,

    /// <summary>A moderator suspended the member: nobody finds them, and they can only read why, download their data and leave.</summary>
    Suspended
}
