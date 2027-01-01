using System.Collections.Frozen;

namespace LetsDate.Common.Authorization;

/// <summary>Which permissions include others. Whoever holds one also holds those behind it, and those that these include.</summary>
public static class PermissionTree
{
    /// <summary>
    /// Only the direct ones: <see cref="Permission.UserAdmin"/> names <see cref="Permission.UserReader"/>, which brings
    /// <see cref="Permission.Public"/> along. <see cref="Permission.SuperAdmin"/> has no line, because it includes all others.
    /// </summary>
    public static IReadOnlyDictionary<Permission, Permission[]> Includes { get; } = new Dictionary<Permission, Permission[]>
    {
        [Permission.Public] = [],
        [Permission.UserReader] = [Permission.Public],
        [Permission.UserAdmin] = [Permission.UserReader],
        [Permission.AuditReader] = [Permission.Public],
        [Permission.ErrorAuditReader] = [Permission.Public],
        [Permission.LogFilesReader] = [Permission.Public],
        [Permission.StatusReader] = [Permission.Public],
        [Permission.PhotoModerator] = [Permission.Public],
        [Permission.Moderator] = [Permission.PhotoModerator],
        [Permission.ProfileCatalogAdmin] = [Permission.Public]
    }.ToFrozenDictionary();
}
