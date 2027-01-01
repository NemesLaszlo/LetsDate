namespace LetsDate.Common.Services.Accounts;

/// <summary>What the features may know about an account.</summary>
public class AccountInfo
{
    /// <summary>It never changes. The profile of the account has the same id.</summary>
    public required Guid Id { get; init; }

    /// <summary>The name to sign in with. Only the person and moderators see it; other members see <c>KnownAs</c> of the profile.</summary>
    public required string UserName { get; init; }

    /// <summary>
    /// The user name in the form of <c>Texts.ForSearch</c>, for the search of the moderators. In a query it has to compare character by
    /// character on every engine, like <c>Member.SearchName</c>.
    /// </summary>
    public required string SearchName { get; init; }

    /// <summary>An administrator has disabled the account. The person cannot sign in, and nobody sees the profile.</summary>
    public required bool Disabled { get; init; }

    /// <summary>
    /// The account was given a permission. Such people are out of reach for moderators: only administrators suspend them or clear their
    /// texts.
    /// </summary>
    public required bool HasPermissions { get; init; }
}
