using System.Net;
using System.Reflection;
using System.Text;
using Cloud.File.Storage.Manager.Common;
using LetsDate.Services.FileStorage.Services;
using LetsDate.Tests.Infrastructure;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging.Abstractions;

namespace LetsDate.Tests.Files;

[Parallelizable(ParallelScope.All)]
public class FileStoreTests
{
    [Test]
    public async Task The_rules_for_all_stores_hold_in_a_folder()
    {
        using var data = new TempFolder();
        await using var app = new TestApp(data.Path);
        await FileStoreRules.CheckAsync(app.Services.GetRequiredService<IFileStore>());
        Assert.That(Directory.GetFiles(data.PathOf("FileStorage"), "*", SearchOption.AllDirectories), Is.Empty);
    }

    [Test]
    public async Task A_folder_of_its_own_is_used()
    {
        using var data = new TempFolder();
        await using var app = new TestApp(data.Path, ("FileStorage:Physical:RootPath", data.PathOf("elsewhere")));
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
        Assert.That(Directory.GetFiles(data.PathOf("FileStorage"), "*", SearchOption.AllDirectories), Is.Empty);
    }

    [TestCase("../database.db")]
    [TestCase("photos/../../database.db")]
    [TestCase("photos/%2e%2e/%2e%2e/database.db")]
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
    public async Task Files_of_the_same_name_are_not_taken_for_each_other()
    {
        await using var app = new TestApp { AddServices = TestController.Add };
        var (client, files) = (app.CreateClient(), app.Services.GetRequiredService<IFileStore>());
        var tags = new List<string>();
        foreach (var folder in new[] { "photos/1", "photos/2" })
        {
            var key = await files.SaveAsync(folder, "small.webp", new MemoryStream([1]), CancellationToken.None);
            tags.Add((await client.GetAsync($"/api/test/file?key={key}")).Headers.ETag!.Tag);
        }
        Assert.That(tags, Is.Unique);
    }

    [TestCase("photos", "")]
    [TestCase("photos", "..")]
    [TestCase("photos", "a/b")]
    [TestCase("photos", "a b")]
    [TestCase("photos", "a\n")]
    [TestCase("photos/", "a")]
    [TestCase("photos//1", "a")]
    [TestCase("../photos", "a")]
    public async Task Names_that_a_store_could_misunderstand_are_refused(string folder, string name)
    {
        await using var app = new TestApp();
        Assert.That(() => app.Services.GetRequiredService<IFileStore>().SaveAsync(folder, name, new MemoryStream([1]), CancellationToken.None),
            Throws.ArgumentException);
    }

    [TestCase("")]
    [TestCase("/")]
    [TestCase("photos/")]
    [TestCase("photos/..")]
    public async Task A_folder_with_a_missing_part_is_not_deleted(string folder)
    {
        await using var app = new TestApp();
        var files = app.Services.GetRequiredService<IFileStore>();
        var key = await files.SaveAsync("photos/1", "small.webp", new MemoryStream([1]), CancellationToken.None);
        Assert.That(() => files.DeleteFolderAsync(folder, CancellationToken.None), Throws.ArgumentException);
        await using var kept = (await files.OpenAsync(key, CancellationToken.None))!.Content;
        Assert.That(kept.ReadByte(), Is.EqualTo(1));
    }

    [Test]
    public async Task A_missing_file_gets_the_usual_error()
    {
        await using var app = new TestApp { AddServices = TestController.Add };
        var response = await app.CreateClient().GetAsync("/api/test/file?key=photos/none");
        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
        Assert.That(await response.Content.ReadAsStringAsync(), Does.Contain("\"error\":\"NotFound\""));
    }

    [Test]
    public async Task A_store_that_closes_what_it_gets_does_not_close_the_stream_of_the_caller()
    {
        // As the library of Amazon does, for which there is no server in Live/.
        var store = new FileStore(DispatchProxy.Create<ICloudFileStorageManager, ClosingStore>(), NullLogger<FileStore>.Instance);
        using var stream = new MemoryStream([1]);
        await store.SaveAsync("photos", stream, CancellationToken.None);
        Assert.That(stream.CanRead);
    }

    /// <summary>Closes the stream of an upload, and can do nothing else.</summary>
    public class ClosingStore : DispatchProxy
    {
        protected override object Invoke(MethodInfo? targetMethod, object?[]? args)
        {
            args!.OfType<Stream>().Single().Dispose();
            return Task.CompletedTask;
        }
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
        // From where the stream is, and it stays open: the caller may need it for the next size of a photo.
        using var stream = new MemoryStream(content) { Position = 5 };
        var rest = await files.SaveAsync("photos", stream, none);
        Assert.That(stream.CanRead, "the stream of the caller stays open");
        Assert.That(await readAsync(rest), Is.EqualTo(content[5..]));
        Assert.That(await files.DeleteAsync(rest, none), Is.True);
        Assert.That(await readAsync(second), Is.Empty);
        Assert.That(await files.OpenAsync("photos/none", none), Is.Null);
        Assert.That(await files.OpenAsync("photos", none), Is.Null, "a folder is not a file");

        Assert.That(await files.DeleteAsync(first, none), Is.True);
        Assert.That(await files.DeleteAsync(first, none), Is.False);
        Assert.That(await files.OpenAsync(first, none), Is.Null);
        Assert.That(await files.DeleteAsync(second, none), Is.True);

        // A name of the caller, and the same one again after an upload that failed.
        var small = await files.SaveAsync("photos/1", "small.webp", new MemoryStream(content), none);
        Assert.That(small, Is.EqualTo("photos/1/small.webp"));
        Assert.That(await files.SaveAsync("photos/1", "small.webp", new MemoryStream([1, 2]), none), Is.EqualTo(small));
        Assert.That(await readAsync(small), Is.EqualTo(new byte[] { 1, 2 }));

        // Everything in the folder, and nothing next to it.
        var large = await files.SaveAsync("photos/1", "large.webp", new MemoryStream([3]), none);
        var deeper = await files.SaveAsync("photos/1/old", "small.webp", new MemoryStream([4]), none);
        var neighbor = await files.SaveAsync("photos/10", "small.webp", new MemoryStream([5]), none);
        Assert.That(await files.DeleteFolderAsync("photos/1", none), Is.True);
        foreach (var key in new[] { small, large, deeper })
            Assert.That(await files.OpenAsync(key, none), Is.Null, key);
        Assert.That(await readAsync(neighbor), Is.EqualTo(new byte[] { 5 }));
        Assert.That(await files.DeleteFolderAsync("photos/1", none), Is.False, "again");
        Assert.That(await files.DeleteFolderAsync("photos/never", none), Is.False);
        Assert.That(await files.DeleteFolderAsync("photos/10", none), Is.True);

        async Task<byte[]> readAsync(string key)
        {
            var file = await files.OpenAsync(key, none);
            await using var read = file!.Content;
            using var copy = new MemoryStream();
            await read.CopyToAsync(copy);
            Assert.That(file.Length, Is.EqualTo(copy.Length));
            return copy.ToArray();
        }
    }
}
