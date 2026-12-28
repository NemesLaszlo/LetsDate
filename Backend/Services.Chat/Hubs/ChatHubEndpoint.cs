using LetsDate.Services.Chat.Settings;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http.Connections;
using Microsoft.AspNetCore.Routing;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;

namespace LetsDate.Services.Chat.Hubs;

public static class ChatHubEndpoint
{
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
