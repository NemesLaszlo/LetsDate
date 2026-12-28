using Microsoft.Extensions.DependencyInjection;

namespace LetsDate.Services.Chat.Services.Conversations;

internal static class ConversationRegistration
{
    /// <summary>Registers the conversations, and the way in which a block takes hold of one.</summary>
    public static IServiceCollection AddConversations(this IServiceCollection services) => services;
}
