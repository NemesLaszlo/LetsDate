using LetsDate.Services.Members.Services.OwnData;
using Microsoft.Extensions.DependencyInjection;

namespace LetsDate.Services.Chat.Services.OwnData;

internal static class OwnDataRegistration
{
    /// <summary>Registers what the chat adds to the download of one's own data.</summary>
    public static IServiceCollection AddOwnData(this IServiceCollection services) => services.AddScoped<IOwnDataPart, OwnDataPart>();
}
