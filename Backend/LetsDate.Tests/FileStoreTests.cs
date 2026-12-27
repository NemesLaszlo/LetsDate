using System.Net;
using System.Text;
using LetsDate.Services.FileStorage;
using LetsDate.Tests.Infrastructure;
using Microsoft.Extensions.DependencyInjection;

namespace LetsDate.Tests;

[Parallelizable(ParallelScope.All)]
public class FileStoreTests
{
    [Test]
    public async Task The_rules_for_all_stores_hold_in_a_folder()
    {
        using var data = new TempFolder();
        await using var app = new TestApp(data.Path);
        await FileStoreRules.CheckAsync(app.Services.GetRequiredService<IFileStore>());
        Assert.That(Directory.GetFiles(data.PathOf("files"), "*", SearchOption.AllDirectories), Is.Empty);
    }

    [Test]
    public async Task A_folder_of_its_own_is_used()
    {
        using var data = new TempFolder();
        await using var app = new TestApp(data.Path, ("FileStorage:Physical:Folder", "elsewhere"));
        var key = await app.Services.GetRequiredService<IFileStore>().SaveAsync("photos", new MemoryStream([1]), CancellationToken.None);
        Assert.That(File.Exists(data.PathOf($"elsewhere/{key}")));
    }

    [Test]
    public async Task A_broken_upload_leaves_nothing()
    {
        using var data = new TempFolder();
        await using var app = new TestApp(data.Path);
        Assert.That(() => app.Services.GetRequiredService<IFileStore>().SaveAsync("photos", new BrokenStream(), CancellationToken.None),
            Throws.TypeOf<IOException>().With.Message.EqualTo("The connection broke."));
        Assert.That(Directory.GetFiles(data.PathOf("files"), "*", SearchOption.AllDirectories), Is.Empty);
    }

    [TestCase("../letsdate.db")]
    [TestCase("photos/../../letsdate.db")]
    [TestCase("photos/%2e%2e/%2e%2e/letsdate.db")]
    public async Task A_key_cannot_leave_the_folder(string key)
    {
        await using var app = new TestApp();
        Assert.That(() => app.Services.GetRequiredService<IFileStore>().OpenAsync(key, CancellationToken.None), Throws.ArgumentException);
    }

    [Test]
    public async Task The_application_sends_a_file_and_asks_the_browser_to_check_again()
    {
        await using var app = new TestApp { AddServices = TestController.Add };
        var client = app.CreateClient();
        var key = await app.Services.GetRequiredService<IFileStore>().SaveAsync("photos", new MemoryStream("a picture"u8.ToArray()), CancellationToken.None);

        var first = await client.GetAsync($"/api/test/file?key={key}");
        Assert.That(await first.Content.ReadAsStringAsync(), Is.EqualTo("a picture"));
        Assert.That(first.Content.Headers.ContentType!.MediaType, Is.EqualTo("image/webp"));
        Assert.That(first.Content.Headers.ContentLength, Is.EqualTo(9));
        Assert.That(first.Headers.CacheControl!.ToString(), Is.EqualTo("no-cache, private"));

        var again = new HttpRequestMessage(HttpMethod.Get, $"/api/test/file?key={key}");
        again.Headers.IfNoneMatch.Add(first.Headers.ETag!);
        Assert.That((await client.SendAsync(again)).StatusCode, Is.EqualTo(HttpStatusCode.NotModified));
    }

    [Test]
    public async Task A_missing_file_gets_the_usual_error()
    {
        await using var app = new TestApp { AddServices = TestController.Add };
        var response = await app.CreateClient().GetAsync("/api/test/file?key=photos/none");
        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
        Assert.That(await response.Content.ReadAsStringAsync(), Does.Contain("\"error\":\"NotFound\""));
    }

    private sealed class BrokenStream : MemoryStream
    {
        public override async Task CopyToAsync(Stream destination, int bufferSize, CancellationToken cancellationToken)
        {
            await destination.WriteAsync(new byte[10], cancellationToken);
            throw new IOException("The connection broke.");
        }
    }
}

/// <summary>What has to hold in every store. The folder is tested here, others in Live/.</summary>
public static class FileStoreRules
{
    public static async Task CheckAsync(IFileStore files)
    {
        var none = CancellationToken.None;
        await files.CheckAsync(none);
        // More than one buffer of any store.
        var content = Encoding.UTF8.GetBytes(string.Concat(Enumerable.Range(0, 200_000).Select(i => $"{i} ")));

        var first = await files.SaveAsync("photos", new MemoryStream(content), none);
        var second = await files.SaveAsync("photos", new MemoryStream([]), none);
        Assert.That(first, Does.StartWith("photos/").And.Not.EqualTo(second));

        Assert.That(await readAsync(first), Is.EqualTo(content));
        Assert.That(await readAsync(second), Is.Empty);
        Assert.That(await files.OpenAsync("photos/none", none), Is.Null);
        Assert.That(await files.OpenAsync("photos", none), Is.Null, "a folder is not a file");

        Assert.That(await files.DeleteAsync(first, none), Is.True);
        Assert.That(await files.DeleteAsync(first, none), Is.False);
        Assert.That(await files.OpenAsync(first, none), Is.Null);
        Assert.That(await files.DeleteAsync(second, none), Is.True);

        async Task<byte[]> readAsync(string key)
        {
            var file = await files.OpenAsync(key, none);
            await using var stream = file!.Content;
            using var copy = new MemoryStream();
            await stream.CopyToAsync(copy);
            Assert.That(file.Length, Is.EqualTo(copy.Length));
            return copy.ToArray();
        }
    }
}
