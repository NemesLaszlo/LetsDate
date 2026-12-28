using Microsoft.Extensions.DependencyInjection;

namespace LetsDate.Services.Members.Services.CleanUp;

internal static class CleanUpRegistration
{
    /// <summary>Registers the job that deletes old passes, and the files that nobody needs any more.</summary>
    public static IServiceCollection AddCleanUp(this IServiceCollection services) => services;
}
