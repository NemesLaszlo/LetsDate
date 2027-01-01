using System.Collections.Concurrent;
using System.Net;
using System.Net.Http.Json;
using System.Net.Sockets;
using System.Text.Json.Nodes;
using System.Text.RegularExpressions;
using LetsDate.Database;
using LetsDate.Startup;
using LetsDate.Tests.Infrastructure;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Routing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Configuration.Json;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace LetsDate.Tests.Start;

[Parallelizable(ParallelScope.All)]
public class StartTests
{
    [Test]
    public async Task The_application_starts_without_any_setting()
    {
        using var data = new TempFolder();
        await using var app = new TestApp(data.Path);
        var ready = await app.CreateClient().GetAsync("/health/ready");
        Assert.That(ready.StatusCode, Is.EqualTo(HttpStatusCode.OK));
        Assert.That(await ready.Content.ReadAsStringAsync(), Is.EqualTo(
            """{"status":"Healthy","checks":{"database":"Healthy","cache":"Healthy","files":"Healthy"}}"""));
        Assert.That(File.Exists(data.PathOf("database.db")));
        Assert.That(Directory.GetFileSystemEntries(data.PathOf("FileStorage")), Is.Empty, "the write check leaves nothing");
    }

    [Test]
    public async Task It_starts_again_on_the_same_data()
    {
        using var data = new TempFolder();
        for (var start = 0; start < 2; start++)
        {
            await using var app = new TestApp(data.Path);
            Assert.That((await app.CreateClient().GetAsync("/health/ready")).StatusCode, Is.EqualTo(HttpStatusCode.OK));
        }
    }

    [Test]
    public async Task A_server_without_its_file_folder_is_degraded_and_keeps_its_requests()
    {
        using var data = new TempFolder();
        await using var app = new TestApp(data.Path);
        var client = app.CreateClient();
        Directory.Delete(data.PathOf("FileStorage"));
        var ready = await client.GetAsync("/health/ready");
        Assert.That(ready.StatusCode, Is.EqualTo(HttpStatusCode.OK));
        Assert.That(await ready.Content.ReadAsStringAsync(), Is.EqualTo(
            """{"status":"Degraded","checks":{"database":"Healthy","cache":"Healthy","files":"Degraded"}}"""), "and no path of the server");
    }

    [Test]
    public async Task A_server_without_its_database_is_alive_but_not_ready()
    {
        await using var app = new TestApp();
        var client = app.CreateClient();
        await using (var scope = app.Services.CreateAsyncScope())
            await scope.ServiceProvider.GetRequiredService<AppDb>().Database.ExecuteSqlRawAsync("DROP TABLE JobRuns");
        var ready = await client.GetAsync("/health/ready");
        Assert.That(ready.StatusCode, Is.EqualTo(HttpStatusCode.ServiceUnavailable));
        Assert.That(await ready.Content.ReadAsStringAsync(), Is.EqualTo(
            """{"status":"Unhealthy","checks":{"database":"Unhealthy","cache":"Healthy","files":"Healthy"}}"""));
        Assert.That((await client.GetAsync("/health/live")).StatusCode, Is.EqualTo(HttpStatusCode.OK));
    }

    [Test]
    public async Task Without_an_answer_from_Redis_a_server_starts_and_is_ready([Values] bool acceptsConnections)
    {
        // Either nobody listens there, or somebody does and never says a word.
        using var silent = new TcpListener(IPAddress.Loopback, 0);
        silent.Start();
        var address = silent.LocalEndpoint.ToString();
        if (!acceptsConnections)
            silent.Stop();
        await using var app = new TestApp(("CacheSettings:Type", "Redis"), ("CacheSettings:RedisCacheSettings:Configuration", address!));
        var ready = await app.CreateClient().GetAsync("/health/ready");
        Assert.That(ready.StatusCode, Is.EqualTo(HttpStatusCode.OK));
        Assert.That(await ready.Content.ReadAsStringAsync(), Is.EqualTo(
            """{"status":"Degraded","checks":{"database":"Healthy","cache":"Degraded","files":"Healthy"}}"""));
    }

    [Test]
    public async Task A_server_that_stops_is_not_ready()
    {
        await using var app = new TestApp();
        var client = app.CreateClient();
        HttpStatusCode? status = null;
        // Asks after the stop began and before the server closes: the host waits for what is registered here.
        app.Services.GetRequiredService<IHostApplicationLifetime>().ApplicationStopping.Register(
            () => status = Task.Run(() => client.GetAsync("/health/ready")).GetAwaiter().GetResult().StatusCode);
        await app.Services.GetRequiredService<IHost>().StopAsync();
        Assert.That(status, Is.EqualTo(HttpStatusCode.ServiceUnavailable));
    }

    [Test]
    public async Task What_the_frontend_asks_first_is_public()
    {
        await using var app = new TestApp();
        var info = (await app.CreateClient().GetFromJsonAsync<JsonObject>("/api/app"))!;
        Assert.That(info["version"]!.GetValue<string>(), Does.Match(@"^\d+\.\d+\.\d+$"));
        info.Remove("version");
        Assert.That(info.ToJsonString(), Is.EqualTo("""
            {"name":"LetsDate","logo":null,"links":{"privacy":null,"terms":null,"contact":null},"demo":false,
            "chat":{"transports":["WebSockets","ServerSentEvents","LongPolling"],"whoMayWrite":"Everybody"},
            "photos":{"maxUploadBytes":10485760,"maxPhotos":8,"requireApproval":true}}
            """.ReplaceLineEndings("")));
    }

    [Test]
    public async Task What_the_frontend_asks_first_follows_the_settings()
    {
        await using var app = new TestApp(("PhotoSettings:MaxUploadSize", "500kb"), ("PhotoSettings:MaxPhotosPerMember", "3"),
            ("PhotoSettings:RequireApproval", "false"), ("ChatSettings:WhoMayWrite", "MutualLikes"), ("DemoData:Enabled", "true"))
        {
            Environment = "Demo"
        };
        Assert.That(await app.CreateClient().GetStringAsync("/api/app"), Does.Contain("\"demo\":true").And.Contain("\"whoMayWrite\":\"MutualLikes\"")
            .And.Contain("{\"maxUploadBytes\":512000,\"maxPhotos\":3,\"requireApproval\":false}"));
    }

    [Test]
    public async Task Who_reached_a_limit_is_told_when_to_come_back()
    {
        await using var app = new TestApp { AddServices = TestController.Add };
        var response = await app.CreateClient().GetAsync("/api/test/limit");
        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.TooManyRequests));
        Assert.That(response.Headers.RetryAfter!.Delta, Is.EqualTo(TimeSpan.FromSeconds(42)));
        Assert.That(await response.Content.ReadAsStringAsync(), Does.Contain("\"error\":\"RateLimited\""));
    }

    [TestCase("GET", "/api/nothing", 404, "NotFound")]
    [TestCase("GET", "/hubs/nothing", 404, "NotFound")]
    [TestCase("POST", "/api/nothing", 404, "NotFound")]
    public async Task An_unknown_address_gets_the_usual_error(string method, string path, int status, string error)
    {
        await using var app = new TestApp();
        var response = await app.CreateClient().SendAsync(new HttpRequestMessage(new HttpMethod(method), path));
        var body = await response.Content.ReadFromJsonAsync<JsonObject>();
        Assert.That((int)response.StatusCode, Is.EqualTo(status));
        Assert.That(body!["error"]!.GetValue<string>(), Is.EqualTo(error));
        Assert.That(body["requestId"]!.GetValue<string>(), Is.Not.Empty);
    }

    [TestCase("/api/test/broken", 500, "Unexpected")]
    [TestCase("/api/test/input?number=11", 400, "InvalidInput")]
    [TestCase("/api/test/input?number=many", 400, "InvalidInput")]
    [TestCase("/api/test/bad", 400, "InvalidInput")]
    public async Task An_error_in_a_controller_has_the_same_form(string path, int status, string error)
    {
        await using var app = new TestApp { AddServices = TestController.Add };
        var response = await app.CreateClient().GetAsync(path);
        var text = await response.Content.ReadAsStringAsync();
        Assert.That((int)response.StatusCode, Is.EqualTo(status));
        Assert.That(text, Does.Contain($"\"error\":\"{error}\"").And.Not.Contain("hidden"));
    }

    [Test]
    public async Task Details_of_an_exception_are_sent_only_when_it_is_switched_on()
    {
        await using var app = new TestApp(("UseDetailedExceptions", "true")) { AddServices = TestController.Add };
        var text = await (await app.CreateClient().GetAsync("/api/test/broken")).Content.ReadAsStringAsync();
        Assert.That(text, Does.Contain("\"details\":[\"InvalidOperationException: "));
    }

    [Test]
    public async Task An_endpoint_without_an_attribute_is_closed()
    {
        await using var app = new TestApp { AddServices = withLogin };
        var client = app.CreateClient();
        var refused = await client.GetAsync("/api/test/forgotten");
        Assert.That(refused.StatusCode, Is.EqualTo(HttpStatusCode.Unauthorized));
        Assert.That(await refused.Content.ReadAsStringAsync(), Does.Contain("\"error\":\"LoginRequired\"").And.Not.Contain("a secret"));
        TestLogin.SignIn(client, Guid.NewGuid());
        Assert.That(await client.GetStringAsync("/api/test/forgotten"), Is.EqualTo("\"a secret\""));
    }

    [Test]
    public async Task What_a_user_may_not_do_gets_the_usual_error()
    {
        await using var app = new TestApp { AddServices = withLogin };
        var client = app.CreateClient();
        TestLogin.SignIn(client, Guid.NewGuid());
        var response = await client.GetAsync("/api/test/admins");
        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.Forbidden));
        Assert.That(await response.Content.ReadAsStringAsync(), Does.Contain("\"error\":\"Forbidden\"").And.Not.Contain("a secret"));
    }

    [Test]
    public async Task A_request_that_is_too_large_is_told_so()
    {
        var log = new ConcurrentQueue<string>();
        await using var app = new TestApp(("HttpSettings:Urls:0", "http://127.0.0.1:0")) { AddServices = withLog(log) };
        app.UseKestrel(); // the server of the other tests has no limits
        var response = await app.CreateClient().PostAsJsonAsync("/api/test/body", new string('a', 200));
        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.RequestEntityTooLarge));
        Assert.That(await response.Content.ReadAsStringAsync(), Does.Contain("\"error\":\"InvalidInput\",\"message\":\"The request is too large.\""));
        Assert.That(log, Has.None.Contains("unhandled exception"));
    }

    [Test]
    public async Task Changes_of_the_settings_file_count_after_a_restart()
    {
        await using var app = new TestApp();
        var files = ((IConfigurationRoot)app.Services.GetRequiredService<IConfiguration>()).Providers.OfType<JsonConfigurationProvider>().ToArray();
        Assert.That(files.Select(f => f.Source.Path), Does.Contain("appsettings.json"));
        Assert.That(files.Where(f => f.Source.ReloadOnChange).Select(f => f.Source.Path), Is.Empty);
    }

    [Test]
    public async Task The_ports_of_the_container_image_cause_no_warning()
    {
        var log = new ConcurrentQueue<string>();
        await using var app = new TestApp(("HttpSettings:Urls:0", "http://127.0.0.1:0"), ("http_ports", "8080"))
        {
            AddServices = withLog(log)
        };
        app.UseKestrel();
        app.CreateClient();
        Assert.That(log, Has.None.Contains("HTTP_PORTS"), "every image of Microsoft sets it");
    }

    [Test]
    public async Task A_running_request_ends_before_the_server_does()
    {
        await using var app = new TestApp(("HttpSettings:Urls:0", "http://127.0.0.1:0")) { AddServices = TestController.Add };
        app.UseKestrel();
        var answer = app.CreateClient().GetStringAsync("/api/test/slow");
        var request = app.Services.GetRequiredService<SlowRequest>();
        await request.Arrived.Task.WaitAsync(TimeSpan.FromSeconds(60));

        var stop = app.Services.GetRequiredService<IHost>().StopAsync();
        Assert.That(app.Services.GetRequiredService<IHostApplicationLifetime>().ApplicationStopping.IsCancellationRequested, Is.True);
        Assert.That(stop.IsCompleted, Is.False, "the server waits for the request");
        request.MayEnd.SetResult();
        Assert.That(await answer, Is.EqualTo("\"done\""));
        await stop;
    }

    [Test]
    public async Task Every_answer_has_the_security_headers()
    {
        await using var app = new TestApp();
        var headers = (await app.CreateClient().GetAsync("/api/nothing")).Headers;
        Assert.That(headers.GetValues("Content-Security-Policy").Single(), Does.StartWith("default-src 'self'; ").And.Contain("frame-ancestors 'none'"));
        Assert.That(headers.GetValues("X-Content-Type-Options").Single(), Is.EqualTo("nosniff"));
        Assert.That(headers.GetValues("X-Frame-Options").Single(), Is.EqualTo("DENY"));
        Assert.That(headers.GetValues("Referrer-Policy").Single(), Is.EqualTo("no-referrer"));
    }

    [Test]
    public async Task Only_the_listed_endpoints_are_public()
    {
        await using var app = new TestApp();
        var endpoints = app.Services.GetRequiredService<EndpointDataSource>().Endpoints.OfType<RouteEndpoint>().ToArray();
        // As the authorization middleware reads it: [AllowAnonymous] wins over everything else.
        var isPublic = endpoints.ToLookup(e => e.Metadata.GetMetadata<IAllowAnonymous>() != null || e.Metadata.GetMetadata<IAuthorizeData>() == null);
        Assert.That(isPublic[true].Select(addressOf).Distinct(), Is.EquivalentTo(listedInClaudeMd()));

        static string addressOf(RouteEndpoint endpoint) => "/" + endpoint.RoutePattern.RawText!.TrimStart('/');
    }

    [Test]
    public async Task The_description_of_the_API_is_there_only_when_it_is_switched_on()
    {
        await using var described = new TestApp(("Swagger:Enabled", "true"));
        var client = described.CreateClient();
        var document = JsonNode.Parse(await client.GetStringAsync("/openapi/v1.json"))!;
        var operation = document["paths"]!["/api/app"]!["get"]!;
        Assert.That(operation["operationId"]!.GetValue<string>(), Is.EqualTo("App_GetInfo"));
        Assert.That(operation["responses"]!.AsObject().Select(r => r.Key), Is.EquivalentTo(new[] { "200", "default" }));
        var error = document["components"]!["schemas"]!["ErrorResponseDTO"]!;
        Assert.That(error["properties"]!.AsObject().Select(p => p.Key), Is.EquivalentTo(new[] { "requestId", "error", "message", "details" }));
        Assert.That(await client.GetStringAsync("/swagger/index.html"), Does.Contain("swagger-ui"));

        await using var shipped = new TestApp();
        Assert.That((await shipped.CreateClient().GetAsync("/openapi/v1.json")).StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
        Assert.That((await shipped.CreateClient().GetAsync("/swagger/index.html")).StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
    }

    [Test]
    public async Task Contradictory_settings_refuse_the_start_with_a_sentence() =>
        Assert.That(await failAsync(null, "--CacheSettings:Type=SqlServer", "--ConnectionStrings:InternalDbType=Postgres"), Is.EqualTo(new[]
        {
            "The application cannot start: ConnectionStrings:InternalDbType is \"Postgres\", but ConnectionStrings:InternalDb still names a file of SQLite.",
            "The application cannot start: CacheSettings:Type is \"SqlServer\", but it has to be one of InMemory, Redis."
        }));

    [Test]
    public async Task A_broken_settings_file_is_one_line()
    {
        var lines = await failAsync("{ \"Swagger\": ");
        Assert.That(lines, Has.Length.EqualTo(1), string.Join("\n", lines));
        Assert.That(lines[0], Does.StartWith("The application cannot start: ").And.Contain("appsettings.json").And.Contain("LineNumber: 0"));
    }

    [TestCase("Loud", "Serilog:MinimumLevel:Default=Loud")]
    [TestCase("appsettings.json", "FileStorage:Physical:RootPath=appsettings.json")]
    [TestCase("unable to open database file", "ConnectionStrings:InternalDb=Data Source=missing/x.db")]
    [TestCase("127.0.0.1:1", "ConnectionStrings:InternalDbType=Postgres", "ConnectionStrings:InternalDb=Host=127.0.0.1;Port=1;Password=hidden")]
    [TestCase("MySQL", "ConnectionStrings:InternalDbType=MySql", "ConnectionStrings:InternalDb=Server=127.0.0.1;Port=1;Password=hidden")]
    public async Task A_failure_at_the_start_is_one_line(string reason, params string[] settings)
    {
        var lines = await failAsync(null, [.. settings.Select(setting => $"--{setting}")]);
        Assert.That(lines, Has.Length.EqualTo(1), string.Join("\n", lines));
        Assert.That(lines[0], Does.Contain("The application cannot start: ").And.Contain(reason).And.Not.Contain("hidden"));
    }

    [Test]
    public void A_job_that_cannot_be_created_is_named()
    {
        var log = new ConcurrentQueue<string>();
        using var folder = new TempFolder();
        // Program has disposed the application when its start failed, and the host cannot be stopped a second time.
        var app = new TestApp(folder.Path)
        {
            AddServices = services =>
            {
                withLog(log)(services);
                services.AddHostedService<BrokenJob>();
            }
        };
        Assert.That(() => app.CreateClient(), Throws.Exception);
        Assert.That(log, Has.One.EqualTo("The application cannot start: This job has no settings."));
    }

    [Test]
    public async Task An_address_in_use_is_named()
    {
        using var other = new TcpListener(IPAddress.Loopback, 0);
        other.Start();
        var lines = await failAsync(null, $"--HttpSettings:Urls:0=http://{other.LocalEndpoint}");
        Assert.That(lines, Has.Length.EqualTo(1), string.Join("\n", lines));
        Assert.That(lines[0], Does.Contain("The application cannot start: ").And.Contain($"{other.LocalEndpoint}"));
    }

    [TestCase(3)]
    [TestCase(1, "ConnectionStrings:InternalDbType=Postgres", "CacheSettings:Type=redis")]
    [TestCase(0, "ConnectionStrings:InternalDbType=Postgres", "CacheSettings:Type=Redis", "FileStorage:Type=Minio")]
    public void Settings_that_a_second_node_cannot_work_with_are_named(int count, params string[] settings)
    {
        var log = new ConcurrentQueue<string>();
        var config = new ConfigurationBuilder()
            .AddInMemoryCollection(settings.Select(setting => setting.Split('=')).Select(s => KeyValuePair.Create(s[0], (string?)s[1]))).Build();
        MultiNodeAdvice.Log(config, new ListLoggerFactory(log), isKubernetes: true);
        Assert.That(log, Has.Count.EqualTo(count).And.All.Contains("node"));

        log.Clear();
        MultiNodeAdvice.Log(config, new ListLoggerFactory(log), isKubernetes: false);
        Assert.That(log, Has.Count.EqualTo(Math.Min(count, 1)).And.All.StartsWith("Before you add a second node"));
    }

    [Test]
    public async Task The_log_names_the_addresses()
    {
        var log = new ConcurrentQueue<string>();
        await using var app = new TestApp(("HttpSettings:Urls:0", "http://127.0.0.1:0"))
        {
            AddServices = withLog(log)
        };
        app.UseKestrel();
        var address = app.CreateClient().BaseAddress!;
        Assert.That(() => log, Has.Some.Contains($"listens on http://127.0.0.1:{address.Port}").After(5000, 20));
    }

    [Test]
    public async Task Database_commands_work_without_a_running_server()
    {
        using var folder = new TempFolder();
        var script = await runAsync(folder, "database", "migrations", "script");
        Assert.That(script.ExitCode, Is.Zero, script.Output);
        Assert.That(script.Output, Does.Contain("CREATE TABLE \"JobRuns\""));
    }

    [Test]
    public async Task A_new_installation_can_be_migrated_by_command()
    {
        using var folder = new TempFolder();
        var migrate = await runAsync(folder, "database", "migrations", "migrate");
        Assert.That(migrate.ExitCode, Is.Zero, migrate.Output);
        Assert.That(File.Exists(folder.PathOf("database.db")));
        var list = await runAsync(folder, "database", "migrations", "list");
        Assert.That(list.Output, Does.Contain("applied: yes").And.Not.Contain("applied: no"));
    }

    private sealed class BrokenJob : BackgroundService
    {
        public BrokenJob() => throw new InvalidOperationException("This job has no settings.");

        protected override Task ExecuteAsync(CancellationToken stoppingToken) => Task.CompletedTask;
    }

    // Runs with the shipped settings, or others, until the start fails, and returns what it wrote about that. Linux
    // also warns about where it keeps its keys.
    private static async Task<string[]> failAsync(string? appSettings, params string[] arguments)
    {
        using var folder = new TempFolder();
        await File.WriteAllTextAsync(folder.PathOf("appsettings.json"),
            appSettings ?? await File.ReadAllTextAsync(Path.Combine(TestFolders.Backend, "LetsDate/appsettings.json")));
        var (exitCode, output) = await runAsync(folder, arguments);
        Assert.That(exitCode, Is.EqualTo(1), output);
        return [.. output.Split('\n').Select(line => line.Trim()).Where(line => line.Length > 0 && !line.Contains(" INF ") && !line.Contains(" WRN "))];
    }

    private static Task<(int ExitCode, string Output)> runAsync(TempFolder folder, params string[] arguments) =>
        TestProgram.RunAsync(folder.Path, [typeof(Program).Assembly.Location, .. arguments]);

    private static void withLogin(IServiceCollection services)
    {
        TestController.Add(services);
        TestLogin.Add(services);
    }

    private static Action<IServiceCollection> withLog(ConcurrentQueue<string> log) => services =>
    {
        TestController.Add(services);
        services.AddSingleton<ILoggerFactory>(new ListLoggerFactory(log));
    };

    // The first column of the table below the heading "Public endpoints".
    private static IEnumerable<string> listedInClaudeMd()
    {
        var section = File.ReadAllText(Path.Combine(TestFolders.Backend, "CLAUDE.md")).Split("## Public endpoints")[1].Split("\n## ")[0];
        return Regex.Matches(section, @"^\| `([^`]+)`", RegexOptions.Multiline).Select(m => m.Groups[1].Value);
    }
}
