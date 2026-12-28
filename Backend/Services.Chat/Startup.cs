using System.Text.Json.Serialization;
using LetsDate.Common;
using LetsDate.Services.Chat.Hubs;
using LetsDate.Services.Chat.Services.OwnData;
using LetsDate.Services.Chat.Settings;
using LetsDate.Services.Members.Services.OwnData;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http.Connections;
using Microsoft.AspNetCore.Routing;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;
using StackExchange.Redis;

namespace LetsDate.Services.Chat;

public static class StartupExtensions
{
    /// <summary>
    /// Registers the conversations, their messages and pictures, and the hub that tells the browsers about them. Needs the members, and comes
    /// after them: it takes the places of the stand-ins that are registered there.
    /// </summary>
    /// <typeparam name="TDb">The context of the application.</typeparam>
    /// <param name="services">The services.</param>
    /// <param name="configuration">
    /// With the sections <c>ChatSettings</c>, and <c>CacheSettings</c>: servers that share a Redis also send through it.
    /// </param>
    public static IServiceCollection AddChat<TDb>(this IServiceCollection services, IConfiguration configuration) where TDb : IChatDbContext
    {
        // The settings and the tables
        services.Configure<ChatSettings>(configuration.GetSection(ChatSettings.Section));
        services.AddScoped<IChatDbContext>(s => s.GetRequiredService<TDb>());

        // The part of the chat in the download of one's own data
        services.AddScoped<IOwnDataPart, OwnDataPart>();

        // The hub. Enums by their names, as in the answers of the controllers
        var signalR = services.AddSignalR()
            .AddJsonProtocol(json => json.PayloadSerializerOptions.Converters.Add(new JsonStringEnumConverter(null, allowIntegerValues: false)));

        // A message that arrives at one server has to reach the browsers of all others.
        if (string.Equals(configuration["CacheSettings:Type"], "Redis", StringComparison.OrdinalIgnoreCase))
        {
            var redis = configuration.GetSection("CacheSettings:RedisCacheSettings");
            signalR.AddStackExchangeRedis(redis["Configuration"]!, options =>
            {
                // Installations that share a Redis would otherwise hear each other.
                options.Configuration.ChannelPrefix = RedisChannel.Literal($"{redis["InstanceName"]}signalr");
                // Without this a server that starts while Redis is away would never connect to it.
                options.Configuration.AbortOnConnectFail = false;
            });
        }

        return services;
    }

    /// <summary>What is wrong with the settings, one sentence each.</summary>
    public static IEnumerable<string> CheckChatSettings(IConfiguration configuration)
    {
        var problems = new List<string>();
        configuration.CheckSection<ChatSettings>(ChatSettings.Section, problems);
        return problems;
    }

    /// <summary>Opens <see cref="ChatHub"/> for the transports that are on in the settings.</summary>
    public static void MapChatHub(this IEndpointRouteBuilder app)
    {
        var enabled = app.ServiceProvider.GetRequiredService<IOptions<ChatSettings>>().Value.Transports.GetEnabled();
        app.MapHub<ChatHub>(ChatHub.Path, options => options.Transports = enabled.Aggregate(HttpTransportType.None, (all, one) => all | typeOf(one)));
    }

    private static HttpTransportType typeOf(ChatTransport transport) => transport switch
    {
        ChatTransport.WebSockets => HttpTransportType.WebSockets,
        ChatTransport.ServerSentEvents => HttpTransportType.ServerSentEvents,
        ChatTransport.LongPolling => HttpTransportType.LongPolling,
        _ => throw new ArgumentOutOfRangeException(nameof(transport), transport, null)
    };
}
