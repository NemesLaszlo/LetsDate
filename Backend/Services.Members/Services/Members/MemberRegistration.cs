using Microsoft.Extensions.DependencyInjection;

namespace LetsDate.Services.Members.Services.Members;

internal static class MemberRegistration
{
    /// <summary>Registers the profiles, the rule for who sees whom, and what moderators do with a member.</summary>
    public static IServiceCollection AddMemberPages(this IServiceCollection services) =>
        services.AddScoped<ICurrentMember, CurrentMember>()
            .AddScoped<IMemberVisibility, MemberVisibility>()
            .AddScoped<IMemberReader, MemberReader>()
            .AddScoped<IMemberActivity, MemberActivity>()
            .AddScoped<MemberFilter>()
            .AddScoped<IMemberService, MemberService>()
            .AddScoped<IMemberModerationService, MemberModerationService>();
}
