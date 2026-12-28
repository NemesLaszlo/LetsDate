using Microsoft.Extensions.DependencyInjection;

namespace LetsDate.Services.Safety.Services.CleanUp;

internal static class CleanUpRegistration
{
    /// <summary>Registers the job that deletes settled reports when their time is over.</summary>
    public static IServiceCollection AddCleanUp(this IServiceCollection services) => services;
}
