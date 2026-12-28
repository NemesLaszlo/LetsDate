using Microsoft.Extensions.DependencyInjection;

namespace LetsDate.Services.Members.Services.OwnData;

internal static class OwnDataRegistration
{
    /// <summary>Registers what this project adds to the download of one's own data.</summary>
    public static IServiceCollection AddOwnData(this IServiceCollection services) => services.AddScoped<IOwnDataPart, OwnDataPart>();
}
