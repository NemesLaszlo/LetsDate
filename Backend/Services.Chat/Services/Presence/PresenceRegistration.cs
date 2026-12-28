using Microsoft.Extensions.DependencyInjection;

namespace LetsDate.Services.Chat.Services.Presence;

internal static class PresenceRegistration
{
    /// <summary>Registers who is online.</summary>
    public static IServiceCollection AddPresence(this IServiceCollection services) => services;
}
