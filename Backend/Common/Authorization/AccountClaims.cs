using System.Security.Claims;

namespace LetsDate.Common.Authorization;

/// <summary>Reads who sent a request, or who is at the other end of a hub connection.</summary>
public static class AccountClaims
{
    /// <summary>The claim of a permission that an account was given. Those that it includes have none.</summary>
    public const string Permission = "permission";

    /// <summary>The account of the signed-in person.</summary>
    /// <exception cref="CommonLibraries.AppException"><see cref="ErrorCode.LoginRequired"/>: nobody is signed in.</exception>
    public static Guid GetAccountId(this ClaimsPrincipal user) =>
        Guid.TryParse(user.FindFirst(ClaimTypes.NameIdentifier)?.Value, out var id) ? id : throw Errors.LoginRequired();

    /// <summary>
    /// Whether the person holds <see cref="Authorization.Permission.SuperAdmin"/>. Only for rules that also look at somebody else. An endpoint
    /// names its permission in <c>[Authorize]</c>.
    /// </summary>
    public static bool IsAdministrator(this ClaimsPrincipal user) => user.HasClaim(Permission, nameof(Authorization.Permission.SuperAdmin));
}
