using Microsoft.Extensions.DependencyInjection;

namespace LetsDate.Services.Safety.Services.Moderation;

internal static class ModerationRegistration
{
    /// <summary>Registers what moderators do with reports and members.</summary>
    public static IServiceCollection AddModeration(this IServiceCollection services) =>
        services.AddScoped<IModerationMemberService, ModerationMemberService>();
}
