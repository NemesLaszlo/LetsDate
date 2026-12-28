using System.Security.Claims;
using LetsDate.Common.Authorization;

namespace LetsDate.Services.Members.Services.Members;

/// <summary>Who acts on another member.</summary>
/// <param name="Id">The account.</param>
/// <param name="IsAdministrator">Holds <see cref="Permission.SuperAdmin"/>, so accounts that were given a permission are in reach too.</param>
public sealed record Moderator(Guid Id, bool IsAdministrator)
{
    /// <summary>The signed-in person. The endpoint has checked the permission.</summary>
    public static Moderator From(ClaimsPrincipal user) => new(user.GetAccountId(), user.IsAdministrator());
}
