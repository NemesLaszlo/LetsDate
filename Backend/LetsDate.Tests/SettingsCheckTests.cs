using CommonLibraries;
using CommonLibraries.AspNetCore.SecurityHeaders;
using LetsDate.Database;
using LetsDate.Services.Email.Settings;
using LetsDate.Services.FileStorage.Settings;
using LetsDate.Tests.Infrastructure;
using Microsoft.AspNetCore.Builder;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Serilog.Events;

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
    [TestCase("HttpSettings:Urls:0=localhost:5100", "HttpSettings:Urls has \"localhost:5100\", but an address looks like http://localhost:8080.")]
    [TestCase("HttpSettings:Urls=http://+:8080",
        "HttpSettings:Urls is a list, so its first value belongs to HttpSettings:Urls:0, or HttpSettings__Urls__0 as an environment variable.")]
    [TestCase("HttpSettings:Cors:AllowOrigins=https://a.example.com",
        "HttpSettings:Cors:AllowOrigins is a list, so its first value belongs to HttpSettings:Cors:AllowOrigins:0, or HttpSettings__Cors__AllowOrigins__0 as an environment variable.")]
    [TestCase("HttpSettings:Cors:MaxAgeSeconds=abc", "HttpSettings:Cors:MaxAgeSeconds has to be a whole number.")]
    [TestCase("CacheSettings:InMemoryCacheSettings:MaxCacheSize=50",
        "CacheSettings:InMemoryCacheSettings:MaxCacheSize has to be a size with its unit, such as 500kb, 50mb or 1gb.")]
    [TestCase("SecurityHeaders:Frame:Value=abc", "SecurityHeaders:Frame:Value has to be one of Deny, SameOrigin.")]
    [TestCase("SecurityHeaders:Frame:Enabled=abc", "SecurityHeaders:Frame:Enabled has to be true or false.")]
    [TestCase("SecurityHeaders:StrictTransportSecurity:MaxAge=abc",
        "SecurityHeaders:StrictTransportSecurity:MaxAge has to be a length of time, such as 12:00:00 or 365.00:00:00.")]
    [TestCase("HttpSettings:Urls:0=http://localhost:1;HttpSettings:Cors:AllowCredentials=", "HttpSettings:Cors:AllowCredentials has to be true or false.")]
    [TestCase("FileStorage:Minio:UseSsl=abc", "FileStorage:Minio:UseSsl has to be true or false.")]
    [TestCase("EmailSettings:Port=abc", "EmailSettings:Port has to be a whole number.")]
    [TestCase("EmailSettings:Port=", "EmailSettings:Port has to be a whole number.")]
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
    }

    [TestCase("EmailSettings:Host")]
    [TestCase("EmailSettings:Port")]
    public void A_null_in_the_file_is_named(string setting)
    {
        var configuration = new ConfigurationBuilder().AddInMemoryCollection([new(setting, null)]).Build();
        Assert.That(SettingsCheck.FindProblems(configuration), Is.EqualTo(new[] { $"{setting} is null. Write a value, or leave the setting out." }));
    }

    [Test]
    public void Every_wrong_form_is_reported_at_once() =>
        Assert.That(find("SecurityHeaders:Frame:Enabled=abc", "SecurityHeaders:ContentType:Enabled=abc", "EmailSettings:Port=abc"), Has.Count.EqualTo(3));

    [Test]
    public void The_shipped_file_has_the_form_that_an_update_writes()
    {
        // Otherwise every new installation rewrites it at its first start and keeps a backup.
        using var folder = new TempFolder();
        var shipped = File.ReadAllText(Path.Combine(TestFolders.Backend, "LetsDate/appsettings.json"));
        foreach (var name in new[] { "appsettings.json", "appsettings.template.json" })
            File.WriteAllText(folder.PathOf(name), shipped);
        WebApplication.CreateBuilder(new WebApplicationOptions { ContentRootPath = folder.Path }).Common().ConfigureAppSettingsPatch();
        Assert.That(File.ReadAllText(folder.PathOf("appsettings.json")), Is.EqualTo(shipped));
        Assert.That(Directory.GetFiles(folder.Path), Has.Length.EqualTo(2), "no backup");
    }

    [Test]
    public void Every_shipped_setting_and_section_has_a_comment_above_it()
    {
        var lines = shippedLines();
        var names = Enumerable.Range(0, lines.Length).Where(i => lines[i].StartsWith('"') && lines[i].Contains("\": ")).ToArray();
        Assert.That(names, Has.Length.GreaterThan(80));
        Assert.That(names.Where(i => !lines[i - 1].StartsWith("//", StringComparison.Ordinal)).Select(i => lines[i]), Is.Empty);
    }

    [TestCase("DatabaseSettings", "Type", typeof(DbType))]
    [TestCase("FileStorage", "Type", typeof(FileStoreType))]
    [TestCase("EmailSettings", "Encryption", typeof(EmailEncryption))]
    [TestCase("Frame", "Value", typeof(FrameOptions))]
    [TestCase("MinimumLevel", "Default", typeof(LogEventLevel))]
    public void A_choice_lists_all_its_values_and_its_default(string section, string setting, Type values)
    {
        var lines = shippedLines();
        var start = Array.IndexOf(lines, $"\"{section}\": {{");
        var end = Array.FindIndex(lines, start, line => line.StartsWith($"\"{setting}\": ", StringComparison.Ordinal));
        var choices = lines[start..end].Where(line => line.StartsWith("// - ", StringComparison.Ordinal))
            .Select(line => line[5..].Split(':')[0]).TakeLast(Enum.GetNames(values).Length).ToArray();
        var shipped = lines[end].Split('"')[3];
        Assert.That(choices, Is.EquivalentTo(Enum.GetNames(values).Select(name => name == shipped ? $"{name} (default)" : name)));
    }

    private static string[] shippedLines() =>
        [.. File.ReadAllLines(Path.Combine(TestFolders.Backend, "LetsDate/appsettings.json")).Select(line => line.Trim())];

    [TestCase("Postgres", "Host=x;Database=d")]
    [TestCase("SqlServer", "Server=x;Database=d")]
    [TestCase("MySql", "Server=x;Database=d")]
    [TestCase("Sqlite", "Data Source=x.db")]
    public void A_connection_string_of_the_right_engine_is_fine(string type, string connection) =>
        Assert.That(find($"DatabaseSettings:Type={type}", $"DatabaseSettings:ConnectionString={connection}"), Is.Empty);

    [Test]
    public void A_password_without_encryption_has_to_be_written_out() =>
        Assert.That(find("EmailSettings:Host=mail", "EmailSettings:SenderAddress=a@example.com", "EmailSettings:User=u", "EmailSettings:Password=p",
            "EmailSettings:Encryption=None"), Is.Empty);

    [Test]
    public void Addresses_for_containers_are_fine() =>
        Assert.That(find("HttpSettings:Urls:0=http://+:8080", "HttpSettings:Urls:1=http://*:8081", "HttpSettings:Urls:2=https://[::1]:8443"), Is.Empty);

    private static IReadOnlyList<string> find(params string[] settings) => SettingsCheck.FindProblems(new ConfigurationBuilder()
        .AddInMemoryCollection(settings.Select(s => s.Split('=', 2)).ToDictionary(s => s[0], s => (string?)s[1])).Build());
}
