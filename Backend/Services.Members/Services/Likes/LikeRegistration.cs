using Microsoft.Extensions.DependencyInjection;

namespace LetsDate.Services.Members.Services.Likes;

internal static class LikeRegistration
{
    /// <summary>Registers the likes and their lists.</summary>
    public static IServiceCollection AddLikes(this IServiceCollection services) => services.AddScoped<ILikeService, LikeService>();
}
