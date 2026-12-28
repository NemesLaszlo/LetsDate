using LetsDate.Common;
using LetsDate.Services.Members.Services.Blocks;
using LetsDate.Services.Members.Services.CleanUp;
using LetsDate.Services.Members.Services.Discover;
using LetsDate.Services.Members.Services.Likes;
using LetsDate.Services.Members.Services.Members;
using LetsDate.Services.Members.Services.Notifications;
using LetsDate.Services.Members.Services.OwnData;
using LetsDate.Services.Members.Services.Photos;
using LetsDate.Services.Members.Services.Profile;
using LetsDate.Services.Members.Settings;
using Microsoft.Extensions.Configuration;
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
    /// <param name="services">The services.</param>
    /// <param name="configuration">With the sections <c>PhotoSettings</c> and <c>ProfileSettings</c>.</param>
    public static IServiceCollection AddMembers<TDb>(this IServiceCollection services, IConfiguration configuration) where TDb : IMembersDbContext =>
        services.Configure<PhotoSettings>(configuration.GetSection(PhotoSettings.Section))
            .Configure<ProfileSettings>(configuration.GetSection(ProfileSettings.Section))
            .AddScoped<IMembersDbContext>(s => s.GetRequiredService<TDb>())
            .AddNotifications()
            .AddMemberPages()
            .AddProfile()
            .AddDiscover()
            .AddLikes()
            .AddPhotos()
            .AddBlocks()
            .AddOwnData()
            .AddCleanUp();

    /// <summary>What is wrong with the settings, one sentence each.</summary>
    public static IEnumerable<string> CheckMemberSettings(IConfiguration configuration)
    {
        var problems = new List<string>();
        configuration.CheckSection<PhotoSettings>(PhotoSettings.Section, problems);
        configuration.CheckSection<ProfileSettings>(ProfileSettings.Section, problems);
        return problems;
    }
}
