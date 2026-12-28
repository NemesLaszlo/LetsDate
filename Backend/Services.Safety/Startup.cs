using LetsDate.Services.Safety.Services.CleanUp;
using LetsDate.Services.Safety.Services.Moderation;
using LetsDate.Services.Safety.Services.OwnData;
using LetsDate.Services.Safety.Services.Reports;
using Microsoft.Extensions.DependencyInjection;

namespace LetsDate.Services.Safety;

public static class Startup
{
    /// <summary>Registers the reports, and what moderators do with them and with members. Needs the members and the chat.</summary>
    /// <typeparam name="TDb">The context of the application.</typeparam>
    public static IServiceCollection AddSafety<TDb>(this IServiceCollection services) where TDb : ISafetyDbContext =>
        services.AddScoped<ISafetyDbContext>(s => s.GetRequiredService<TDb>())
            .AddReports()
            .AddModeration()
            .AddOwnData()
            .AddCleanUp();
}
