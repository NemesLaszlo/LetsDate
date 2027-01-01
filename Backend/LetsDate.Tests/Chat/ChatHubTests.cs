using System.Net;
using System.Net.Http.Json;
using System.Reflection;
using System.Text.Json.Nodes;
using LetsDate.Services.Chat.Hubs;
using LetsDate.Services.Chat.Models.Live.DTOs;
using LetsDate.Services.Members.Models.Members;
using LetsDate.Tests.Infrastructure;
using Microsoft.AspNetCore.SignalR.StackExchangeRedis;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;

namespace LetsDate.Tests.Chat;

[Parallelizable(ParallelScope.All)]
public sealed class ChatHubTests
{
    private const string Negotiate = $"{ChatHub.Path}/negotiate?negotiateVersion=1";

    private static readonly Guid any = Guid.NewGuid();

    private readonly TestApp _app = new()
    {
        AddServices = services =>
        {
            TestLogin.Add(services);
            TestAccounts.Add(services);
        }
    };

    [OneTimeSetUp]
    public Task CreateAccounts() => _app.CreateAccountsAsync();

    [OneTimeTearDown]
    public ValueTask Stop() => _app.DisposeAsync();

    [Test]
    public async Task The_hub_needs_a_login() =>
        Assert.That((await _app.CreateClient().PostAsync(Negotiate, null)).StatusCode, Is.EqualTo(HttpStatusCode.Unauthorized));

    [TestCase("", "WebSockets,ServerSentEvents,LongPolling")]
    [TestCase("LongPolling", "WebSockets,ServerSentEvents")]
    [TestCase("ServerSentEvents,LongPolling", "WebSockets")]
    [TestCase("WebSockets", "ServerSentEvents,LongPolling")]
    public async Task The_hub_and_the_frontend_know_which_transports_are_on(string off, string on)
    {
        await using var app = new TestApp([.. off.Split(',', StringSplitOptions.RemoveEmptyEntries).Select(t => ($"ChatSettings:Transports:{t}", "false"))])
        {
            AddServices = TestLogin.Add
        };
        var client = TestLogin.SignIn(app.CreateClient(), any);
        var offer = await (await client.PostAsync(Negotiate, null)).Content.ReadFromJsonAsync<JsonObject>();
        // The server of the tests has no WebSockets, and then the hub does not offer them.
        Assert.That(offer!["availableTransports"]!.AsArray().Select(t => (string)t!["transport"]!), Is.SubsetOf(on.Split(',')).And.SupersetOf(
            on.Split(',').Except(["WebSockets"])));
        var info = await client.GetFromJsonAsync<JsonObject>("/api/app");
        Assert.That(info!["chat"]!["transports"]!.AsArray().Select(t => (string)t!), Is.EqualTo(on.Split(',')));
    }

    [Test]
    public async Task Every_method_answers_a_member()
    {
        await using var page = await HubPage.OpenAsync(_app, await _app.AddPersonAsync("ada"));
        var calls = new Dictionary<string, object>
        {
            [nameof(ChatHub.SendMessage)] = new { ConversationId = any, ClientMessageId = any, Text = "Hello" },
            [nameof(ChatHub.GetMessages)] = new { ConversationId = any, AfterSeq = 3 },
            [nameof(ChatHub.Sync)] = new { },
            [nameof(ChatHub.MarkDelivered)] = new { ConversationId = any, UpToSeq = 1 },
            [nameof(ChatHub.MarkRead)] = new { ConversationId = any, UpToSeq = 1 },
            [nameof(ChatHub.Typing)] = new { ConversationId = any },
            [nameof(ChatHub.WatchPresence)] = new { MemberIds = new[] { any } }
        };
        Assert.That(calls.Keys, Is.EquivalentTo(typeof(ChatHub).GetMethods(BindingFlags.Public | BindingFlags.Instance | BindingFlags.DeclaredOnly)
            .Where(m => m.ReturnType.IsGenericType).Select(m => m.Name)));
        foreach (var (method, input) in calls)
        {
            var answer = await page.CallAsync(method, input);
            // Not InvalidInput and no exception: the call has come through to the work, which nobody has written yet.
            Assert.That(((bool)answer["ok"]!, (string?)answer["error"]), Is.EqualTo((false, "Unexpected")), method);
        }
    }

    [Test]
    public async Task Every_call_checks_its_input()
    {
        await using var page = await HubPage.OpenAsync(_app, await _app.AddPersonAsync("ben"));
        foreach (var (method, input) in new (string, object?)[]
        {
            (nameof(ChatHub.SendMessage), new { ConversationId = any, ClientMessageId = any, Text = " " }),
            (nameof(ChatHub.SendMessage), new { ConversationId = any, ClientMessageId = any, Text = "\0" }),
            (nameof(ChatHub.GetMessages), new { ConversationId = any, AfterSeq = 1, BeforeSeq = 9 }),
            (nameof(ChatHub.GetMessages), new { ConversationId = any, Limit = 101 }),
            (nameof(ChatHub.WatchPresence), new { MemberIds = Enumerable.Repeat(any, 101) }), (nameof(ChatHub.Sync), null)
        })
            Assert.That((string?)(await page.CallAsync(method, input))["error"], Is.EqualTo("InvalidInput"), $"{method} {input}");
    }

    [TestCase(null, "ProfileIncomplete")]
    [TestCase(MemberState.Suspended, "MemberSuspended")]
    public async Task Who_is_no_active_member_can_do_nothing(MemberState? state, string error)
    {
        await using var page = await HubPage.OpenAsync(_app, await _app.AddPersonAsync($"cleo {state}", state));
        var answer = await page.CallAsync(nameof(ChatHub.Sync), new { });
        Assert.That(((bool)answer["ok"]!, (string?)answer["error"], answer["data"]), Is.EqualTo((false, error, (JsonNode?)null)));
    }

    [Test]
    public void Every_method_takes_and_sends_one_object()
    {
        var methods = typeof(ChatHub).GetMethods(BindingFlags.Public | BindingFlags.Instance | BindingFlags.DeclaredOnly).Where(m => m.ReturnType.IsGenericType)
            .Concat(typeof(IChatClient).GetMethods()).ToArray();
        Assert.That(methods.Where(m => m.GetParameters() is not [{ ParameterType.IsClass: true }]).Select(m => m.Name), Is.Empty);
        Assert.That(methods.Where(m => m.ReturnType.IsGenericType && !m.ReturnType.GetGenericArguments()[0].IsAssignableTo(typeof(HubAnswerDTO)))
            .Select(m => m.Name), Is.Empty);
    }

    [Test]
    public async Task Servers_that_share_a_Redis_send_through_it()
    {
        await using var app = new TestApp(("CacheSettings:Type", "redis"), ("CacheSettings:RedisCacheSettings:Configuration", "127.0.0.1:1,connectTimeout=100"),
            ("CacheSettings:RedisCacheSettings:InstanceName", "ours:"));
        var redis = app.Services.GetRequiredService<IOptions<RedisOptions>>().Value.Configuration;
        Assert.That(redis.ChannelPrefix.ToString(), Is.EqualTo("ours:signalr"));
        Assert.That(redis.AbortOnConnectFail, Is.False, "a server that starts while Redis is away finds it later");
    }
}
