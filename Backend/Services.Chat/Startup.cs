using LetsDate.Common;
using LetsDate.Services.Chat.Services.Conversations;
using LetsDate.Services.Chat.Services.Live;
using LetsDate.Services.Chat.Services.Messages;
using LetsDate.Services.Chat.Services.OwnData;
using LetsDate.Services.Chat.Services.Pictures;
using LetsDate.Services.Chat.Services.Presence;
using LetsDate.Services.Chat.Settings;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace LetsDate.Services.Chat;

public static class Startup
{
    /// <summary>
    /// Registers the conversations, their messages and pictures, and the hub that tells the browsers about them. Needs the members, and comes
    /// after them: it takes the places of the stand-ins that are registered there.
    /// </summary>
    /// <typeparam name="TDb">The context of the application.</typeparam>
    /// <param name="services">The services.</param>
    /// <param name="configuration">With the sections <c>ChatSettings</c>, and <c>CacheSettings</c>: servers that share a Redis also send through it.</param>
    public static IServiceCollection AddChat<TDb>(this IServiceCollection services, IConfiguration configuration) where TDb : IChatDbContext =>
        services.Configure<ChatSettings>(configuration.GetSection(ChatSettings.Section))
            .AddScoped<IChatDbContext>(s => s.GetRequiredService<TDb>())
            .AddConversations()
            .AddMessages()
            .AddPictures()
            .AddLive(configuration)
            .AddPresence()
            .AddOwnData();

    /// <summary>What is wrong with the settings, one sentence each.</summary>
    public static IEnumerable<string> CheckChatSettings(IConfiguration configuration)
    {
        var problems = new List<string>();
        configuration.CheckSection<ChatSettings>(ChatSettings.Section, problems);
        return problems;
    }
}
