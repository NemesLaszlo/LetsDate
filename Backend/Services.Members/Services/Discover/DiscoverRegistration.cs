using Microsoft.Extensions.DependencyInjection;

namespace LetsDate.Services.Members.Services.Discover;

internal static class DiscoverRegistration
{
    /// <summary>Registers the next profiles, and the passes.</summary>
    public static IServiceCollection AddDiscover(this IServiceCollection services) => services.AddScoped<IDiscoverService, DiscoverService>();
}
