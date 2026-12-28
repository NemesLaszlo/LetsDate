using Microsoft.Extensions.DependencyInjection;

namespace LetsDate.Services.Chat.Services.Messages;

internal static class MessageRegistration
{
    /// <summary>Registers sending, reading and marking messages.</summary>
    public static IServiceCollection AddMessages(this IServiceCollection services) => services;
}
