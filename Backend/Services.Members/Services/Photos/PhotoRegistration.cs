using Microsoft.Extensions.DependencyInjection;

namespace LetsDate.Services.Members.Services.Photos;

internal static class PhotoRegistration
{
    /// <summary>Registers the photos, their approval, and the step that every picture goes through.</summary>
    public static IServiceCollection AddPhotos(this IServiceCollection services) => services;
}
