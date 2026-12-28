using LetsDate.Common.Authorization;

namespace LetsDate.Authorization;

/// <summary>Lets <c>[Authorize(nameof(Permission.Moderator))]</c> work: a policy for each permission, with its name.</summary>
internal static class PermissionPolicies
{
    /// <summary>The claim of a permission that an account was given. Those that it includes have none; the policies know them.</summary>
    public const string ClaimType = "permission";

    public static void AddPermissionPolicies(this IServiceCollection services)
    {
        var authorization = services.AddAuthorizationBuilder();
        foreach (var needed in Enum.GetValues<Permission>())
            authorization.AddPolicy($"{needed}", policy =>
            {
                policy.RequireAuthenticatedUser();
                if (needed != Permission.Public) // everybody who is signed in has it
                    policy.RequireClaim(ClaimType, Enum.GetValues<Permission>().Where(held => includes(held, needed)).Select(held => $"{held}"));
            });
    }

    private static bool includes(Permission held, Permission needed) =>
        held == needed || held == Permission.SuperAdmin || PermissionTree.Includes[held].Any(next => includes(next, needed));
}
