using Microsoft.Extensions.DependencyInjection;

namespace LetsDate.Services.Members.Services.Profile;

internal static class ProfileRegistration
{
    /// <summary>Registers the answers and interests of the members, and the list that they choose from.</summary>
    public static IServiceCollection AddProfile(this IServiceCollection services) =>
        services.AddScoped<IProfileChoiceService, ProfileChoiceService>().AddScoped<IProfileCatalogService, ProfileCatalogService>();
}
