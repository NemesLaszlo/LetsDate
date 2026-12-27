using LetsDate.Tests.Infrastructure;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace LetsDate.Tests;

[Parallelizable(ParallelScope.All)]
public class SettingsCheckTests
{
    [Test]
    public void The_shipped_settings_and_no_settings_at_all_are_fine()
    {
        Assert.That(find(), Is.Empty);
        using var app = new TestApp();
        Assert.That(SettingsCheck.FindProblems(app.Services.GetRequiredService<IConfiguration>()), Is.Empty);
    }

    [TestCase("DatabaseSettings:Type=Oracle", "DatabaseSettings:Type is \"Oracle\", but it has to be one of Sqlite, Postgres, SqlServer, MySql.")]
    [TestCase("DatabaseSettings:Type=1", "DatabaseSettings:Type is \"1\", but it has to be one of Sqlite, Postgres, SqlServer, MySql.")]
    [TestCase("DatabaseSettings:Type=mysql", "DatabaseSettings:Type is \"MySql\", but DatabaseSettings:ConnectionString is empty.")]
    [TestCase("DatabaseSettings:Schema=app", "DatabaseSettings:Type is \"Sqlite\", which has no schemas, but DatabaseSettings:Schema is set.")]
    [TestCase("CacheSettings:Type=MySql", "CacheSettings:Type is \"MySql\", but it has to be one of InMemory, Redis.")]
    [TestCase("CacheSettings:Type=None", "CacheSettings:Type is \"None\", but it has to be one of InMemory, Redis.")]
    [TestCase("CacheSettings:Type=Redis", "CacheSettings:Type is \"Redis\", but CacheSettings:RedisCacheSettings:Configuration is empty.")]
    [TestCase("FileStorage:Type=Ftp",
        "FileStorage:Type is \"Ftp\", but it has to be one of Physical, S3, AzureBlob, Minio, GoogleCloudStorage, Box, SharePoint.")]
    [TestCase("FileStorage:Type=GoogleCloudStorage", "FileStorage:Type is \"GoogleCloudStorage\", but FileStorage:GoogleCloudStorage:Bucket is empty.")]
    [TestCase("FileStorage:Type=GoogleCloudStorage;FileStorage:GoogleCloudStorage:Bucket=b;FileStorage:GoogleCloudStorage:ClientEmail=a@b.c",
        "FileStorage:GoogleCloudStorage needs both ClientEmail and PrivateKey, or none of them.")]
    [TestCase("FileStorage:Type=AzureBlob;FileStorage:AzureBlob:AccountName=a;FileStorage:AzureBlob:AccountKey=c2VjcmV0",
        "FileStorage:Type is \"AzureBlob\", but FileStorage:AzureBlob:Container is empty.")]
    [TestCase("EmailSettings:Host=mail", "EmailSettings:Host is set, but EmailSettings:SenderAddress is empty.")]
    [TestCase("EmailSettings:Host=mail;EmailSettings:SenderAddress=nobody", "EmailSettings:SenderAddress is \"nobody\", which is not an email address.")]
    [TestCase("EmailSettings:Host=mail;EmailSettings:SenderAddress=a@example.com;EmailSettings:User=u", "EmailSettings:User is set, but EmailSettings:Password is empty.")]
    [TestCase("EmailSettings:Host=mail;EmailSettings:SenderAddress=a@example.com;EmailSettings:Password=p", "EmailSettings:Password is set, but EmailSettings:User is empty.")]
    [TestCase("EmailSettings:Host=mail;EmailSettings:SenderAddress=a@example.com;EmailSettings:Port=0", "EmailSettings:Port is 0, but a port is a number from 1 to 65535.")]
    [TestCase("EmailSettings:Encryption=Ssl", "EmailSettings:Encryption is \"Ssl\", but it has to be one of Auto, StartTls, Tls, None.")]
    [TestCase("HttpSettings:Urls:0=localhost:5100", "HttpSettings:Urls has \"localhost:5100\", but an address looks like http://localhost:5100.")]
    public void A_contradiction_gets_one_sentence(string settings, string expected) =>
        Assert.That(find(settings.Split(';')), Is.EqualTo(new[] { expected }));

    [TestCase("S3", 4)]
    [TestCase("AzureBlob", 3)]
    [TestCase("Minio", 4)]
    [TestCase("Box", 6)]
    [TestCase("SharePoint", 5)]
    public void Each_missing_setting_of_a_file_store_is_named(string type, int count)
    {
        var problems = find($"FileStorage:Type={type}");
        Assert.That(problems, Has.Count.EqualTo(count));
        Assert.That(problems, Has.All.StartsWith($"FileStorage:Type is \"{type}\", but FileStorage:{type}:").And.All.EndsWith(" is empty."));
    }

    [Test]
    public void A_wrong_form_is_reported_without_the_value()
    {
        var database = find("DatabaseSettings:Type=SqlServer", "DatabaseSettings:ConnectionString=Host=x;Password=hidden");
        Assert.That(database, Has.Count.EqualTo(1));
        Assert.That(database[0], Does.StartWith("DatabaseSettings:Type is \"SqlServer\", but DatabaseSettings:ConnectionString cannot be read: ")
            .And.Not.Contain("hidden"));
        var files = find("FileStorage:Type=AzureBlob", "FileStorage:AzureBlob:AccountName=a", "FileStorage:AzureBlob:Container=c",
            "FileStorage:AzureBlob:AccountKey=hidden!");
        Assert.That(files, Has.Count.EqualTo(1));
        Assert.That(files[0], Does.StartWith("FileStorage:Type is \"AzureBlob\", but its settings cannot be used: ").And.Not.Contain("hidden"));
        Assert.That(find("EmailSettings:Port=many"), Has.Count.EqualTo(1).And.One.Contains("EmailSettings:Port"));
    }

    [TestCase("Postgres", "Host=x;Database=d")]
    [TestCase("SqlServer", "Server=x;Database=d")]
    [TestCase("MySql", "Server=x;Database=d")]
    [TestCase("Sqlite", "Data Source=x.db")]
    public void A_connection_string_of_the_right_engine_is_fine(string type, string connection) =>
        Assert.That(find($"DatabaseSettings:Type={type}", $"DatabaseSettings:ConnectionString={connection}"), Is.Empty);

    [Test]
    public void Addresses_for_containers_are_fine() =>
        Assert.That(find("HttpSettings:Urls:0=http://+:8080", "HttpSettings:Urls:1=http://*:8081", "HttpSettings:Urls:2=https://[::1]:8443"), Is.Empty);

    private static IReadOnlyList<string> find(params string[] settings) => SettingsCheck.FindProblems(new ConfigurationBuilder()
        .AddInMemoryCollection(settings.Select(s => s.Split('=', 2)).ToDictionary(s => s[0], s => (string?)s[1])).Build());
}
