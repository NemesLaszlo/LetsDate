using LetsDate.Common;
using LetsDate.Services.Members.Services.Blocks;
using LetsDate.Services.Members.Services.Discover;
using LetsDate.Services.Members.Services.Likes;
using LetsDate.Services.Members.Services.Members;
using LetsDate.Services.Members.Services.Notifications;
using LetsDate.Services.Members.Services.OwnData;
using LetsDate.Services.Members.Services.Profile;
using LetsDate.Services.Members.Settings;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace LetsDate.Services.Members;

public static class StartupExtensions
{
    /// <summary>
    /// Registers the members: their profiles and photos, who sees whom, Discover, likes and blocks, and the download of one's own data.
    /// </summary>
    /// <typeparam name="TDb">The context of the application.</typeparam>
    /// <param name="services">The services.</param>
    /// <param name="configuration">With the sections <c>PhotoSettings</c> and <c>ProfileSettings</c>.</param>
    public static IServiceCollection AddMembers<TDb>(this IServiceCollection services, IConfiguration configuration) where TDb : IMembersDbContext
    {
        // The settings and the tables
        services.Configure<PhotoSettings>(configuration.GetSection(PhotoSettings.Section));
        services.Configure<ProfileSettings>(configuration.GetSection(ProfileSettings.Section));
        services.AddScoped<IMembersDbContext>(s => s.GetRequiredService<TDb>());

        // The member who is signed in, and who sees whom
        services.AddScoped<ICurrentMember, CurrentMember>();
        services.AddScoped<IMemberActivity, MemberActivity>();
        services.AddScoped<IMemberVisibility, MemberVisibility>();

        // The profiles, the search for them, and what moderators do with a member
        services.AddScoped<IMemberReader, MemberReader>();
        services.AddScoped<MemberFilter>();
        services.AddScoped<IMemberService, MemberService>();
        services.AddScoped<IMemberModerationService, MemberModerationService>();

        // The answers and interests of the members, and the list that they choose from
        services.AddScoped<IProfileChoiceService, ProfileChoiceService>();
        services.AddScoped<IProfileCatalogService, ProfileCatalogService>();

        // Discover, passes and likes
        services.AddScoped<IDiscoverService, DiscoverService>();
        services.AddScoped<ILikeService, LikeService>();

        // Stand-ins that do nothing, so this project needs no chat. The chat is registered later and takes their places
        services.AddScoped<IMemberNotifier, SilentNotifier>();
        services.AddScoped<IConversationGate, NoConversations>();

        // The part of the members in the download of one's own data. The other features register theirs
        services.AddScoped<IOwnDataPart, OwnDataPart>();

        return services;
    }

    /// <summary>What is wrong with the settings, one sentence each.</summary>
    public static IEnumerable<string> CheckMemberSettings(IConfiguration configuration)
    {
        var problems = new List<string>();
        configuration.CheckSection<PhotoSettings>(PhotoSettings.Section, problems);
        configuration.CheckSection<ProfileSettings>(ProfileSettings.Section, problems);
        return problems;
    }
}
