using System.Text.Json.Serialization;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using StackExchange.Redis;

namespace LetsDate.Services.Chat.Services.Live;

internal static class LiveRegistration
{
    /// <summary>Registers SignalR, which connects the browsers. With a cache on Redis, all servers send through it.</summary>
    public static IServiceCollection AddLive(this IServiceCollection services, IConfiguration configuration)
    {
        // Enums by their names, as in the answers of the controllers.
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
}
