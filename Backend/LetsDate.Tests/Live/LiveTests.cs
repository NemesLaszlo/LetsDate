using System.Net;
using System.Net.Http.Json;
using System.Text.Json.Nodes;
using LetsDate.Database;
using LetsDate.Services.Email.Services;
using LetsDate.Services.FileStorage.Services;
using LetsDate.Tests.Infrastructure;
using Microsoft.Extensions.DependencyInjection;

namespace LetsDate.Tests.Live;

/// <summary>Tests on real servers. compose.yaml in this folder starts them and tells how to run these tests.</summary>
[Category("Live")]
[Parallelizable(ParallelScope.All)]
[FixtureLifeCycle(LifeCycle.InstancePerTestCase)]
public class LiveTests
{
    private readonly string _name = $"test_{Guid.NewGuid():N}";

    [OneTimeSetUp]
    public static void NeedServers()
    {
        if (Environment.GetEnvironmentVariable("LETSDATE_LIVE_TESTS") != "1")
            Assert.Ignore("Set LETSDATE_LIVE_TESTS=1 to run the tests that need real servers.");
    }

    [TestCase(DbType.Postgres, null)]
    [TestCase(DbType.Postgres, "app")]
    [TestCase(DbType.SqlServer, null)]
    [TestCase(DbType.SqlServer, "app")]
    [TestCase(DbType.MySql, null)]
    public async Task Servers_that_start_together_share_a_database(DbType type, string? schema)
    {
        var database = new DatabaseConnection(type, connectionTo(type), schema);
        (string, string)[] settings =
        [
            ("DatabaseSettings:Type", $"{type}"), ("DatabaseSettings:ConnectionString", database.ConnectionString), ("DatabaseSettings:Schema", schema ?? "")
        ];
        await using var one = new TestApp(settings);
        await using var two = new TestApp(settings);
        try
        {
            var answers = await Task.WhenAll(new[] { one, two }.Select(app => Task.Run(() => app.CreateClient().GetAsync("/health/ready"))));
            Assert.That(answers.Select(a => a.StatusCode), Has.All.EqualTo(HttpStatusCode.OK));
            await DatabaseRules.CheckAsync(database);
        }
        finally
        {
            await using var db = AppDbFactory.Create(database);
            await db.Database.EnsureDeletedAsync();
        }
    }

    [Test]
    public async Task Redis_is_the_cache_of_all_servers()
    {
        (string, string)[] settings = [("CacheSettings:Type", "Redis"), ("CacheSettings:RedisCacheSettings:Configuration", "127.0.0.1:31379")];
        await using var one = new TestApp(settings);
        await using var two = new TestApp(settings);
        Assert.That((await one.CreateClient().GetAsync("/health/ready")).StatusCode, Is.EqualTo(HttpStatusCode.OK));
        await one.Services.GetRequiredService<CommonLibraries.ICache>().SetAsync(_name, ["value"], new() { SlidingExpiration = TimeSpan.FromMinutes(1) });
        Assert.That(await two.Services.GetRequiredService<CommonLibraries.ICache>().GetArrayAsync<string>(_name), Is.EqualTo(new[] { "value" }));
    }

    [Test]
    public async Task Files_go_to_MinIO([Values("", "a/folder")] string folder)
    {
        await using var app = new TestApp(("FileStorage:Type", "Minio"), ("FileStorage:Minio:Endpoint", "127.0.0.1:31900"),
            ("FileStorage:Minio:UseSsl", "false"), ("FileStorage:Minio:AccessKey", "letsdate"), ("FileStorage:Minio:SecretKey", "LetsDate_1"),
            ("FileStorage:Minio:Bucket", _name.Replace('_', '-')), ("FileStorage:Minio:Folder", folder));
        await checkStoreAsync(app);
    }

    [Test]
    public async Task Files_go_to_Azure([Values("", "a/folder")] string folder)
    {
        // The account and the key are the public ones of the emulator.
        await using var app = new TestApp(("FileStorage:Type", "AzureBlob"), ("FileStorage:AzureBlob:AccountName", "devstoreaccount1"),
            ("FileStorage:AzureBlob:AccountKey", "Eby8vdM02xNOcqFlqUwJPLlmEtlCDXJ1OUzFT50uSRZ6IFsuFq2UVErCz4I6tq/K1SZFPTOtr/KBHBeksoGMGw=="),
            ("FileStorage:AzureBlob:Endpoint", "http://127.0.0.1:31100/devstoreaccount1"),
            ("FileStorage:AzureBlob:Container", _name.Replace('_', '-')), ("FileStorage:AzureBlob:Folder", folder));
        await checkStoreAsync(app);
    }

    [Test]
    public async Task A_store_that_refuses_the_key_is_degraded()
    {
        await using var app = new TestApp(("FileStorage:Type", "Minio"), ("FileStorage:Minio:Endpoint", "127.0.0.1:31900"),
            ("FileStorage:Minio:UseSsl", "false"), ("FileStorage:Minio:AccessKey", "letsdate"), ("FileStorage:Minio:SecretKey", "wrong"),
            ("FileStorage:Minio:Bucket", "any"));
        var ready = await app.CreateClient().GetAsync("/health/ready");
        Assert.That(ready.StatusCode, Is.EqualTo(HttpStatusCode.OK));
        Assert.That(await ready.Content.ReadAsStringAsync(), Does.Contain("\"files\":\"Degraded\""));
    }

    [Test]
    public async Task A_mail_arrives()
    {
        await using var app = new TestApp(("EmailSettings:Host", "127.0.0.1"), ("EmailSettings:Port", "31025"),
            ("EmailSettings:SenderAddress", "no-reply@example.com"));
        Assert.That(await app.Services.GetRequiredService<IEmailSender>().SendAsync(new("ada@example.com", _name, "Hello"), CancellationToken.None), Is.True);
        using var inbox = new HttpClient { BaseAddress = new Uri("http://127.0.0.1:31080") };
        Assert.That(async () => (await inbox.GetFromJsonAsync<JsonNode>("/api/messages?pageSize=100"))!["results"]!.AsArray().Select(m => (string?)m!["subject"]),
            Does.Contain(_name).After(5000, 100));
    }

    private static async Task checkStoreAsync(TestApp app)
    {
        var files = app.Services.GetRequiredService<IFileStore>();
        await files.CheckAsync(CancellationToken.None); // also before the first file
        await FileStoreRules.CheckAsync(files);
    }

    private string connectionTo(DbType type) => type switch
    {
        DbType.Postgres => $"Host=127.0.0.1;Port=31432;Username=postgres;Password=LetsDate_1;Database={_name}",
        DbType.SqlServer => $"Server=127.0.0.1,31433;User Id=sa;Password=LetsDate_1;TrustServerCertificate=true;Database={_name}",
        _ => $"Server=127.0.0.1;Port=31306;User ID=root;Password=LetsDate_1;Database={_name}"
    };
}
