using CommonLibraries;
using CommonLibraries.AspNetCore.SecurityHeaders;
using LetsDate.Common.Settings;
using LetsDate.Database;
using LetsDate.Services.Chat;
using LetsDate.Services.Chat.Settings;
using LetsDate.Services.Email.Settings;
using LetsDate.Services.FileStorage.Settings;
using LetsDate.Services.Members.Settings;
using LetsDate.Startup;
using LetsDate.Tests.Infrastructure;
using Microsoft.AspNetCore.Builder;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;
using Serilog.Events;

namespace LetsDate.Tests.Start;

[Parallelizable(ParallelScope.All)]
public class SettingsCheckTests
{
    [Test]
    public void The_shipped_settings_and_no_settings_at_all_are_fine()
    {
        Assert.That(find(), Is.Empty);
        using var app = new TestApp();
        Assert.That(SettingsCheck.FindProblems(app.Services.GetRequiredService<IConfiguration>(), "Production"), Is.Empty);
    }

    [TestCase("ConnectionStrings:InternalDbType=Oracle", "ConnectionStrings:InternalDbType is \"Oracle\", but it has to be one of Sqlite, MsSql, Postgres, MySql.")]
    [TestCase("ConnectionStrings:InternalDbType=1", "ConnectionStrings:InternalDbType is \"1\", but it has to be one of Sqlite, MsSql, Postgres, MySql.")]
    [TestCase("ConnectionStrings:InternalDbType=mysql", "ConnectionStrings:InternalDbType is \"MySql\", but ConnectionStrings:InternalDb is empty.")]
    [TestCase("ConnectionStrings:InternalDbType=MsSql;ConnectionStrings:InternalDb=Data Source=database.db",
        "ConnectionStrings:InternalDbType is \"MsSql\", but ConnectionStrings:InternalDb still names a file of SQLite.")]
    [TestCase("ConnectionStrings:MySqlServerVersion=eight", "ConnectionStrings:MySqlServerVersion has to be a version, such as 8.4.0.")]
    [TestCase("FileStorage:Physical:RootPath=", "FileStorage:Type is \"Physical\", but FileStorage:Physical:RootPath is empty.")]
    [TestCase("Swagger:Enabled=yes", "Swagger:Enabled has to be true or false.")]
    [TestCase("UseDetailedExceptions=yes", "UseDetailedExceptions has to be true or false.")]
    [TestCase("ConnectionStrings:Schema=app", "ConnectionStrings:InternalDbType is \"Sqlite\", which has no schemas, but ConnectionStrings:Schema is set.")]
    [TestCase("CacheSettings:Type=MySql", "CacheSettings:Type is \"MySql\", but it has to be one of InMemory, Redis.")]
    [TestCase("CacheSettings:Type=None", "CacheSettings:Type is \"None\", but it has to be one of InMemory, Redis.")]
    [TestCase("CacheSettings:Type=Redis", "CacheSettings:Type is \"Redis\", but CacheSettings:RedisCacheSettings:Configuration is empty.")]
    [TestCase("FileStorage:Type=Ftp",
        "FileStorage:Type is \"Ftp\", but it has to be one of Physical, AzureBlob, AmazonS3, Minio, Box, SharePoint, GoogleCloudStorage.")]
    [TestCase("FileStorage:Type=GoogleCloudStorage", "FileStorage:Type is \"GoogleCloudStorage\", but FileStorage:GoogleCloudStorage:BucketName is empty.")]
    [TestCase("FileStorage:Type=GoogleCloudStorage;FileStorage:GoogleCloudStorage:BucketName=b;FileStorage:GoogleCloudStorage:ClientEmail=a@b.c",
        "FileStorage:GoogleCloudStorage needs both ClientEmail and PrivateKey, or none of them.")]
    [TestCase("FileStorage:Type=AzureBlob;FileStorage:AzureBlob:AccountName=a;FileStorage:AzureBlob:AccountKey=c2VjcmV0",
        "FileStorage:Type is \"AzureBlob\", but FileStorage:AzureBlob:ContainerName is empty.")]
    [TestCase("EmailSettings:SmtpHost=mail", "EmailSettings:SmtpHost is set, but EmailSettings:FromEmail is empty.")]
    [TestCase("EmailSettings:SmtpHost=mail;EmailSettings:FromEmail=nobody", "EmailSettings:FromEmail is \"nobody\", which is not an email address.")]
    [TestCase("EmailSettings:SmtpHost=mail;EmailSettings:FromEmail=a@example.com;EmailSettings:SmtpUser=u", "EmailSettings:SmtpUser is set, but EmailSettings:SmtpPassword is empty.")]
    [TestCase("EmailSettings:SmtpHost=mail;EmailSettings:FromEmail=a@example.com;EmailSettings:SmtpPassword=p", "EmailSettings:SmtpPassword is set, but EmailSettings:SmtpUser is empty.")]
    [TestCase("EmailSettings:SmtpHost=mail;EmailSettings:FromEmail=a@example.com;EmailSettings:SmtpPort=0", "EmailSettings:SmtpPort is 0, but a port is a number from 1 to 65535.")]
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
    [TestCase("FileStorage:Minio:UseSSL=abc", "FileStorage:Minio:UseSSL has to be true or false.")]
    [TestCase("EmailSettings:SmtpPort=abc", "EmailSettings:SmtpPort has to be a whole number.")]
    [TestCase("EmailSettings:SmtpPort=", "EmailSettings:SmtpPort has to be a whole number.")]
    [TestCase("PhotoSettings:MaxPhotosPerMember=0", "PhotoSettings:MaxPhotosPerMember has to be a number from 1 to 12.")]
    [TestCase("PhotoSettings:MaxPhotosPerMember=13", "PhotoSettings:MaxPhotosPerMember has to be a number from 1 to 12.")]
    [TestCase("PhotoSettings:MaxUploadSize=10", "PhotoSettings:MaxUploadSize has to be a size with its unit, such as 500kb or 10mb.")]
    [TestCase("PhotoSettings:MaxUploadSize=", "PhotoSettings:MaxUploadSize has to be a size with its unit, such as 500kb or 10mb.")]
    [TestCase("PhotoSettings:MaxUploadSize=0mb", "PhotoSettings:MaxUploadSize has to be a size with its unit, such as 500kb or 10mb.")]
    [TestCase("ChatSettings:WhoMayWrite=Nobody", "ChatSettings:WhoMayWrite has to be one of Everybody, MutualLikes.")]
    [TestCase("ChatSettings:MessagesPerMinute=0", "ChatSettings:MessagesPerMinute has to be a number from 1 to 600.")]
    [TestCase("ChatSettings:MessagesPerMinute=601", "ChatSettings:MessagesPerMinute has to be a number from 1 to 600.")]
    [TestCase("ChatSettings:NewConversationsPerDay=0", "ChatSettings:NewConversationsPerDay has to be a number from 1 to 1000.")]
    [TestCase("ChatSettings:NewConversationsPerDay=1001", "ChatSettings:NewConversationsPerDay has to be a number from 1 to 1000.")]
    [TestCase("ChatSettings:Transports:WebSockets=false;ChatSettings:Transports:ServerSentEvents=false;ChatSettings:Transports:LongPolling=false",
        "ChatSettings:Transports switches all three off, but the chat needs at least one way to the browsers.")]
    [TestCase("ChatSettings:Transports:WebSockets=no", "ChatSettings:Transports:WebSockets has to be true or false.")]
    [TestCase("SafetySettings:KeepReportsFor=23:00:00", "SafetySettings:KeepReportsFor has to be from 1 to 3650 days, such as 180.00:00:00.")]
    [TestCase("SafetySettings:KeepReportsFor=3651.00:00:00", "SafetySettings:KeepReportsFor has to be from 1 to 3650 days, such as 180.00:00:00.")]
    [TestCase("ProfileSettings:Parts:Pets=", "ProfileSettings:Parts:Pets has to be true or false.")]
    [TestCase("DemoData:Enabled=true", "DemoData:Enabled is true, but the environment is \"Production\". The password of the invented people is public, "
        + "so they are made only in the environments Development and Demo.")]
    public void A_contradiction_gets_one_sentence(string settings, string expected) =>
        Assert.That(find(settings.Split(';')), Is.EqualTo(new[] { expected }));

    [TestCase("Development")]
    [TestCase("Demo")]
    public void Demo_data_is_fine_where_nobody_real_signs_in(string environment) =>
        Assert.That(findIn(environment, "DemoData:Enabled=true"), Is.Empty);

    [Test]
    public void An_environment_variable_switches_one_transport_off()
    {
        // With a prefix, so the other tests of this process do not see it.
        const string prefix = "LETSDATE_TEST_TRANSPORT_";
        Environment.SetEnvironmentVariable($"{prefix}ChatSettings__Transports__LongPolling", "false");
        var configuration = new ConfigurationBuilder().AddJsonFile(Path.Combine(TestFolders.Backend, "LetsDate/appsettings.json")).AddEnvironmentVariables(prefix).Build();
        Assert.That(SettingsCheck.FindProblems(configuration, "Production"), Is.Empty);
        using var services = new ServiceCollection().AddChat<AppDb>(configuration).BuildServiceProvider();
        Assert.That(services.GetRequiredService<IOptions<ChatSettings>>().Value.Transports.GetEnabled(),
            Is.EqualTo(new[] { ChatTransport.WebSockets, ChatTransport.ServerSentEvents }));
    }

    // Each switch belongs to a part, so none can be forgotten where profiles are read.
    [Test]
    public void Every_part_of_a_profile_has_a_switch_that_is_on() =>
        Assert.That(typeof(ProfilePartSettings).GetProperties().Where(p => (bool)p.GetValue(new ProfilePartSettings())!).Select(p => p.Name),
            Is.EqualTo(Enum.GetNames<ProfilePart>()));

    [TestCase("AmazonS3", 4)]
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
        var database = find("ConnectionStrings:InternalDbType=MsSql", "ConnectionStrings:InternalDb=Host=x;Password=hidden");
        Assert.That(database, Has.Count.EqualTo(1));
        Assert.That(database[0], Does.StartWith("ConnectionStrings:InternalDbType is \"MsSql\", but ConnectionStrings:InternalDb cannot be read: ")
            .And.Not.Contain("hidden"));
        var files = find("FileStorage:Type=AzureBlob", "FileStorage:AzureBlob:AccountName=a", "FileStorage:AzureBlob:ContainerName=c",
            "FileStorage:AzureBlob:AccountKey=hidden!");
        Assert.That(files, Has.Count.EqualTo(1));
        Assert.That(files[0], Does.StartWith("FileStorage:Type is \"AzureBlob\", but its settings cannot be used: ").And.Not.Contain("hidden"));
    }

    [TestCase("EmailSettings:SmtpHost")]
    [TestCase("EmailSettings:SmtpPort")]
    public void A_null_in_the_file_is_named(string setting)
    {
        var configuration = new ConfigurationBuilder().AddInMemoryCollection([new(setting, null)]).Build();
        Assert.That(SettingsCheck.FindProblems(configuration, "Production"), Is.EqualTo(new[] { $"{setting} is null. Write a value, or leave the setting out." }));
    }

    [Test]
    public void Every_wrong_form_is_reported_at_once() =>
        Assert.That(find("SecurityHeaders:Frame:Enabled=abc", "SecurityHeaders:ContentType:Enabled=abc", "EmailSettings:SmtpPort=abc"), Has.Count.EqualTo(3));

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

    [TestCase("ConnectionStrings", "InternalDbType", typeof(InternalDbType))]
    [TestCase("FileStorage", "Type", typeof(FileStoreType))]
    [TestCase("EmailSettings", "Encryption", typeof(EmailEncryption))]
    [TestCase("ChatSettings", "WhoMayWrite", typeof(ChatPartners))]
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
    [TestCase("MsSql", "Server=x;Database=d")]
    [TestCase("MySql", "Server=x;Database=d")]
    [TestCase("Sqlite", "Data Source=x.db")]
    public void A_connection_string_of_the_right_engine_is_fine(string type, string connection) =>
        Assert.That(find($"ConnectionStrings:InternalDbType={type}", $"ConnectionStrings:InternalDb={connection}"), Is.Empty);

    [Test]
    public void A_password_without_encryption_has_to_be_written_out() =>
        Assert.That(find("EmailSettings:SmtpHost=mail", "EmailSettings:FromEmail=a@example.com", "EmailSettings:SmtpUser=u", "EmailSettings:SmtpPassword=p",
            "EmailSettings:Encryption=None"), Is.Empty);

    [Test]
    public void Addresses_for_containers_are_fine() =>
        Assert.That(find("HttpSettings:Urls:0=http://+:8080", "HttpSettings:Urls:1=http://*:8081", "HttpSettings:Urls:2=https://[::1]:8443"), Is.Empty);

    private static IReadOnlyList<string> find(params string[] settings) => findIn("Production", settings);

    private static IReadOnlyList<string> findIn(string environment, params string[] settings) => SettingsCheck.FindProblems(new ConfigurationBuilder()
        .AddInMemoryCollection(settings.Select(s => s.Split('=', 2)).ToDictionary(s => s[0], s => (string?)s[1])).Build(), environment);
}
