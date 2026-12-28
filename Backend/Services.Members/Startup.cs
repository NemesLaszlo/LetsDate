using LetsDate.Services.Members.Services.Blocks;
using LetsDate.Services.Members.Services.CleanUp;
using LetsDate.Services.Members.Services.Discover;
using LetsDate.Services.Members.Services.Likes;
using LetsDate.Services.Members.Services.Members;
using LetsDate.Services.Members.Services.Notifications;
using LetsDate.Services.Members.Services.OwnData;
using LetsDate.Services.Members.Services.Photos;
using LetsDate.Services.Members.Services.Profile;
using Microsoft.Extensions.DependencyInjection;

namespace LetsDate.Services.Members;

public static class Startup
{
    /// <summary>
    /// Registers the members: their profiles and photos, who sees whom, Discover, likes and blocks, and the download of one's own data.
    /// </summary>
    /// <remarks>
    /// The chat comes later and registers itself for <see cref="IMemberNotifier"/> and <see cref="IConversationGate"/>. Until then,
    /// stand-ins that do nothing are here, so this project needs no chat.
    /// </remarks>
    /// <typeparam name="TDb">The context of the application.</typeparam>
    public static IServiceCollection AddMembers<TDb>(this IServiceCollection services) where TDb : IMembersDbContext =>
        services.AddScoped<IMembersDbContext>(s => s.GetRequiredService<TDb>())
            .AddNotifications()
            .AddMemberPages()
            .AddProfile()
            .AddDiscover()
            .AddLikes()
            .AddPhotos()
            .AddBlocks()
            .AddOwnData()
            .AddCleanUp();
}
