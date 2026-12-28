using System.Security.Claims;
using System.Text.Encodings.Web;
using LetsDate.Authorization;
using LetsDate.Common.Authorization;
using Microsoft.AspNetCore.Authentication;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace LetsDate.Tests.Infrastructure;

/// <summary>A stand-in for the login: whoever names an account in a header is that account.</summary>
public class TestLogin(IOptionsMonitor<AuthenticationSchemeOptions> options, ILoggerFactory log, UrlEncoder encoder)
    : AuthenticationHandler<AuthenticationSchemeOptions>(options, log, encoder)
{
    private const string Header = "X-Test-User";

    public static void Add(IServiceCollection services) =>
        services.AddAuthentication("Test").AddScheme<AuthenticationSchemeOptions, TestLogin>("Test", null);

    /// <summary>Signs a browser in.</summary>
    /// <param name="client">The browser.</param>
    /// <param name="accountId">The account.</param>
    /// <param name="permissions">What it was given. <see cref="Permission.Public"/> needs no mention.</param>
    /// <returns>The same browser.</returns>
    public static HttpClient SignIn(HttpClient client, Guid accountId, params Permission[] permissions)
    {
        client.DefaultRequestHeaders.Remove(Header);
        client.DefaultRequestHeaders.Add(Header, $"{accountId} {string.Join(' ', permissions)}");
        return client;
    }

    protected override Task<AuthenticateResult> HandleAuthenticateAsync()
    {
        if (!Request.Headers.TryGetValue(Header, out var header))
            return Task.FromResult(AuthenticateResult.NoResult());
        var words = header.ToString().Split(' ', StringSplitOptions.RemoveEmptyEntries);
        var user = new ClaimsPrincipal(new ClaimsIdentity(
        [
            new Claim(ClaimTypes.NameIdentifier, words[0]), new Claim(ClaimTypes.Name, "Ada Example"),
            .. words[1..].Select(permission => new Claim(PermissionPolicies.ClaimType, permission))
        ], Scheme.Name));
        return Task.FromResult(AuthenticateResult.Success(new AuthenticationTicket(user, Scheme.Name)));
    }
}
