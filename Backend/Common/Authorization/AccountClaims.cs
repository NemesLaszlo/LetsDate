using System.Security.Claims;

namespace LetsDate.Common.Authorization;

/// <summary>Reads who sent a request, or who is at the other end of a hub connection.</summary>
public static class AccountClaims
{
    /// <summary>The account of the signed-in person.</summary>
    /// <exception cref="CommonLibraries.AppException"><see cref="ErrorCode.LoginRequired"/>: nobody is signed in.</exception>
    public static Guid GetAccountId(this ClaimsPrincipal user) =>
        Guid.TryParse(user.FindFirst(ClaimTypes.NameIdentifier)?.Value, out var id) ? id : throw Errors.LoginRequired();
}
