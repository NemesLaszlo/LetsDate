using LetsDate.Database;
using Microsoft.EntityFrameworkCore;

namespace LetsDate.Tests.Infrastructure;

/// <summary>A database of its own on one engine. It is empty at first, and deleted afterwards.</summary>
public sealed class TestEngineDatabase : IAsyncDisposable
{
    private readonly TempFolder _folder = new();

    public TestEngineDatabase(DbType type, string? schema = null)
    {
        if (type != DbType.Sqlite)
            LiveServers.Need();
        Connection = new(type, type == DbType.Sqlite
            ? $"Data Source={_folder.PathOf("test.db")}"
            : LiveServers.ConnectionTo(type, $"test_{Guid.NewGuid():N}"), schema);
    }

    public DatabaseConnection Connection { get; }

    /// <summary>What a server needs to use it.</summary>
    public (string, string)[] Settings =>
    [
        ("DatabaseSettings:Type", $"{Connection.Type}"), ("DatabaseSettings:ConnectionString", Connection.ConnectionString),
        ("DatabaseSettings:Schema", Connection.Schema ?? "")
    ];

    /// <summary>A connection of its own, as another server has it.</summary>
    public AppDb Open() => AppDbFactory.Create(Connection);

    public async Task MigrateAsync()
    {
        await using var db = Open();
        await db.Database.MigrateAsync();
    }

    public async Task SaveAsync(params object[] rows)
    {
        await using var db = Open();
        db.AddRange(rows);
        await db.SaveChangesAsync();
    }

    public async ValueTask DisposeAsync()
    {
        await using (var db = Open())
            await db.Database.EnsureDeletedAsync();
        _folder.Dispose();
    }
}
