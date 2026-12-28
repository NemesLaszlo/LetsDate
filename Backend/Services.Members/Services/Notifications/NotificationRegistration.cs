using Microsoft.Extensions.DependencyInjection;

namespace LetsDate.Services.Members.Services.Notifications;

internal static class NotificationRegistration
{
    /// <summary>Registers a stand-in that tells nobody. The one of the chat, which is registered later, takes its place.</summary>
    public static IServiceCollection AddNotifications(this IServiceCollection services) => services.AddScoped<IMemberNotifier, SilentNotifier>();
}
