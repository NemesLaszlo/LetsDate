using Microsoft.Extensions.DependencyInjection;

namespace LetsDate.Services.Members.Services.Blocks;

internal static class BlockRegistration
{
    /// <summary>Registers the blocks, and a stand-in for the conversations until the chat registers its own.</summary>
    public static IServiceCollection AddBlocks(this IServiceCollection services) => services.AddScoped<IConversationGate, NoConversations>();
}
