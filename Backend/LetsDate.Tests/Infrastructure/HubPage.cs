using System.Text.Json.Nodes;
using LetsDate.Common.Authorization;
using LetsDate.Services.Chat.Hubs;
using Microsoft.AspNetCore.Http.Connections;
using Microsoft.AspNetCore.SignalR.Client;

namespace LetsDate.Tests.Infrastructure;

/// <summary>An open page: a connection to the hub of the chat.</summary>
internal sealed class HubPage : IAsyncDisposable
{
    private static readonly TimeSpan patience = TimeSpan.FromSeconds(20);

    private HubPage(HubConnection connection) => Connection = connection;

    public HubConnection Connection { get; }

    public static async Task<HubPage> OpenAsync(TestApp app, Guid accountId, params Permission[] permissions)
    {
        var headers = TestLogin.SignIn(app.CreateClient(), accountId, permissions).DefaultRequestHeaders;
        var page = new HubPage(new HubConnectionBuilder().WithUrl(new Uri(app.Server.BaseAddress, ChatHub.Path), HttpTransportType.LongPolling, options =>
        {
            options.HttpMessageHandlerFactory = _ => app.Server.CreateHandler();
            foreach (var (name, values) in headers)
                options.Headers[name] = string.Join(' ', values);
        }).Build());
        await page.Connection.StartAsync().WaitAsync(patience);
        return page;
    }

    /// <summary>Calls a method of the hub, and gives the answer as a browser reads it.</summary>
    public Task<JsonObject> CallAsync(string method, object? input) => Connection.InvokeAsync<JsonObject>(method, input).WaitAsync(patience);

    /// <summary>Waits for the next message with this name.</summary>
    public Task<T> HearAsync<T>(string message)
    {
        var heard = new TaskCompletionSource<T>(TaskCreationOptions.RunContinuationsAsynchronously);
        Connection.On<T>(message, content => heard.TrySetResult(content));
        return heard.Task.WaitAsync(patience);
    }

    public ValueTask DisposeAsync() => Connection.DisposeAsync();
}
